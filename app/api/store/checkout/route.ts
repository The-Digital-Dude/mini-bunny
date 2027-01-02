import { nextOrderNumber } from "@/lib/orderNumber"
import { NextResponse, after } from "next/server"
import { syncAlerts } from "@/lib/adminNotifications"
import { takeStock } from "@/lib/stock"
import { auth } from "@/lib/auth"
import { deliveryDates } from "@/lib/deliveryDates"
import { runWorkflows } from "@/lib/workflowEngine"
import { getMembership, priceItems } from "@/lib/pricing"
import prisma from "@/lib/prisma"
import { getCustomerRisk } from "@/lib/customerRisk"
import { getBestAutoDiscount } from "@/lib/autoDiscount"
import { resolveShippingCharge } from "@/lib/shippingZone"
import { logAudit } from "@/lib/auditLog"
import { refreshCustomerSegments } from "@/lib/customerSegments"
import { cookies } from "next/headers"
import { randomUUID } from "crypto"
import { sendOrderConfirmation, sendAdminNewOrder, sendWelcomeEmail } from "@/lib/email"
import { brevoOrderPlaced, brevoAddTags } from "@/lib/brevo"
import { rememberMatch, sendMetaEvent } from "@/lib/metaConversionsApi"
import { sendWhatsAppMessage, buildWhatsAppOrderConfirmation } from "@/lib/whatsapp"

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { items, address, paymentMethod, subtotal, shippingCharge, total,
      note, giftWrap, giftMessage, giftWrapCharge, isGuest, guestEmail,
      loyaltyPointsRedeemed, loyaltyDiscount, storeCreditRedeemed, customFields,
      couponId, couponDiscount: clientCouponDiscount, deliveryDate,
      giftCardCode, giftCardDiscount: clientGCDiscount,
      manualTrxId, manualScreenshotUrl } = body

    // the account is whoever is signed in; an id sent by the browser is never trusted
    const session = await auth().catch(() => null)
    const userId: string | null = session?.user?.id ?? null

    const isManualPayment = !!(manualTrxId || manualScreenshotUrl)

    if (!items?.length || !address || !paymentMethod) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }
    if (items.some((i: any) => !Number.isInteger(i.quantity) || i.quantity < 1)) {
      return NextResponse.json({ error: "Invalid quantity" }, { status: 400 })
    }

    // Determine if a COD deposit is required: either store-wide policy, or
    // this phone number has a poor delivery track record on our own orders.
    let depositAmount = 0
    if (paymentMethod === "COD") {
      const [depositSetting, amountSetting, risk] = await Promise.all([
        prisma.setting.findUnique({ where: { key: "cod_deposit_enabled" } }),
        prisma.setting.findUnique({ where: { key: "cod_deposit_amount" } }),
        getCustomerRisk(address.phone),
      ])
      const globallyEnabled = depositSetting?.value === "true"
      const isHighRisk = risk.riskLevel === "HIGH"
      if (globallyEnabled || isHighRisk) {
        depositAmount = Math.min(Number(amountSetting?.value || 100), total)
      }
    }

    // Re-validate prices and stock from DB — never trust client-sent prices
    const { variantMap, lines } = await priceItems(items, userId)
    const membership = await getMembership(userId)

    for (const item of items) {
      const variant = variantMap[item.variantId]
      if (!variant || !variant.product.isActive) {
        return NextResponse.json({ error: `Product "${item.name}" is no longer available` }, { status: 400 })
      }
      if (variant.stock < item.quantity) {
        return NextResponse.json({
          error: `Only ${variant.stock} unit(s) of "${item.name}" (${item.size}) left in stock`,
        }, { status: 400 })
      }
    }

    // Compute server-side totals from DB prices + fetch tax settings
    const serverSubtotal = items.reduce((sum: number, item: any) => {
      const variant = variantMap[item.variantId]
      return sum + lines[items.indexOf(item)].price * item.quantity
    }, 0)

    const [taxEnabledSetting, taxRateSetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: "tax_enabled" } }),
      prisma.setting.findUnique({ where: { key: "tax_rate" } }),
    ])

    const weights = await prisma.product.findMany({ where: { id: { in: items.map((i: any) => i.productId) } }, select: { id: true, weight: true } })
    const parcel = {
      qty: items.reduce((n: number, i: any) => n + i.quantity, 0),
      grams: items.reduce((n: number, i: any) => n + Number(weights.find((w) => w.id === i.productId)?.weight ?? 0) * i.quantity, 0),
    }
    const serverShippingCharge = membership?.freeShipping ? 0 : await resolveShippingCharge(address.district, serverSubtotal, parcel)
    const memberDiscount = membership ? Math.round((serverSubtotal * membership.discountPct) / 100) : 0

    const allowedDates = deliveryDate ? await deliveryDates(address.district) : null
    if (allowedDates && !allowedDates.includes(deliveryDate)) {
      return NextResponse.json({ error: "That delivery date is not available. Please choose another." }, { status: 400 })
    }
    const taxEnabled = taxEnabledSetting?.value === "true"
    const taxRate = Number(taxRateSetting?.value || 0)
    const serverTaxAmount = taxEnabled ? Math.round((serverSubtotal * taxRate) / 100) : 0

    // Gift wrap — validate charge from DB setting
    const giftWrapSetting = giftWrap ? await prisma.setting.findUnique({ where: { key: "gift_wrap_charge" } }) : null
    const serverGiftWrapCharge = giftWrap ? Number(giftWrapSetting?.value || giftWrapCharge || 50) : 0

    // Validate coupon server-side
    let serverCouponDiscount = 0
    let validatedCouponId: string | null = null
    if (couponId) {
      const coupon = await prisma.coupon.findUnique({
        where: { id: couponId },
        include: { rule: true },
      })
      if (coupon && coupon.isActive &&
        !(coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) &&
        !(coupon.maxUses && coupon.usedCount >= coupon.maxUses)) {
        const rule = coupon.rule
        if (rule?.ruleType === "BOGO") {
          const buyQty = rule.buyQty ?? 1
          const getQty = rule.getQty ?? 1
          const units: number[] = []
          for (const item of items) {
            for (let i = 0; i < (item.quantity || 1); i++) {
              units.push(lines[items.indexOf(item)].price)
            }
          }
          units.sort((a: number, b: number) => a - b)
          const freeGroups = Math.floor(units.length / (buyQty + getQty))
          const freeCount = freeGroups * getQty
          serverCouponDiscount = units.slice(0, freeCount).reduce((s: number, p: number) => s + p, 0)
        } else if (coupon.type === "PERCENTAGE") {
          serverCouponDiscount = Math.round((serverSubtotal * Number(coupon.value)) / 100)
          if (rule?.maxDiscount) serverCouponDiscount = Math.min(serverCouponDiscount, Number(rule.maxDiscount))
        } else if (coupon.type === "FLAT") {
          serverCouponDiscount = Math.min(Number(coupon.value), serverSubtotal)
        }
        // Cap at what the client claimed (prevents double-discount exploitation)
        serverCouponDiscount = Math.min(serverCouponDiscount, clientCouponDiscount || 0)
        validatedCouponId = coupon.id
      }
    }

    // Auto discount (bulk/tiered) — server-side validation, never trust client
    const cartItems = items.map((item: any) => ({
      variantId: item.variantId,
      productId: item.productId,
      quantity: item.quantity,
      price: lines[items.indexOf(item)].price,
    }))
    const autoDiscount = await getBestAutoDiscount(cartItems, serverSubtotal).catch(() => null)
    const autoDiscountAmount = autoDiscount?.savingAmount || 0

    // Validate loyalty points redemption
    let serverLoyaltyDiscount = 0
    if (userId && loyaltyPointsRedeemed > 0) {
      const loyaltyAgg = await prisma.loyaltyPoint.aggregate({ where: { userId }, _sum: { points: true } })
      const balance = loyaltyAgg._sum.points ?? 0
      const redemptionRate = Number((await prisma.setting.findUnique({ where: { key: "loyalty_redemption_rate" } }))?.value || 100)
      const maxDiscount = Math.floor(balance / redemptionRate)
      serverLoyaltyDiscount = Math.min(loyaltyDiscount || 0, maxDiscount)
    }

    // Validate store credit redemption
    // Validate store credit redemption
    let serverCreditDiscount = 0
    if (userId && storeCreditRedeemed > 0) {
      const credit = await prisma.storeCredit.findUnique({ where: { userId } })
      serverCreditDiscount = Math.min(storeCreditRedeemed, Number(credit?.balance ?? 0))
    }

    // Validate Gift Card redemption
    let serverGiftCardDiscount = 0
    let validatedGiftCardId: string | null = null
    if (giftCardCode) {
      const gc = await prisma.giftCard.findUnique({
        where: { code: giftCardCode.trim().toUpperCase() },
      })
      if (gc && gc.isActive && (!gc.expiresAt || new Date(gc.expiresAt) >= new Date()) && Number(gc.balance) > 0) {
        const remainingBeforeGC = Math.max(0, serverSubtotal + serverShippingCharge + serverTaxAmount + serverGiftWrapCharge - autoDiscountAmount - memberDiscount - serverLoyaltyDiscount - serverCreditDiscount - serverCouponDiscount)
        serverGiftCardDiscount = Math.min(Number(gc.balance), remainingBeforeGC, clientGCDiscount || Number(gc.balance))
        validatedGiftCardId = gc.id
      }
    }

    const serverTotal = Math.max(0, serverSubtotal + serverShippingCharge + serverTaxAmount + serverGiftWrapCharge - autoDiscountAmount - memberDiscount - serverLoyaltyDiscount - serverCreditDiscount - serverCouponDiscount - serverGiftCardDiscount)

    // Resolve customer account registration
    let resolvedUserId = userId || null
    let isNewUserCreated = false
    const rawEmail = (guestEmail || "").trim().toLowerCase()

    if (!isGuest && !resolvedUserId && rawEmail) {
      let existingUser = await prisma.user.findUnique({ where: { email: rawEmail } })
      if (!existingUser) {
        existingUser = await prisma.user.create({
          data: {
            id: randomUUID(),
            email: rawEmail,
            name: address.name,
            phone: address.phone,
            role: "CUSTOMER",
          },
        })
        isNewUserCreated = true
      }
      resolvedUserId = existingUser.id

      // Save delivery address to user's profile if not existing
      prisma.address.create({
        data: {
          userId: existingUser.id,
          fullName: address.name,
          phone: address.phone,
          division: address.division,
          district: address.district,
          area: address.area,
          address: address.fullAddress,
          isDefault: true,
        },
      }).catch(() => {})
    }

    const order = await prisma.$transaction(async (tx) => {
      // Re-check stock inside transaction to prevent race conditions
      for (const item of items) {
        const ok = await takeStock(tx, item.variantId, item.quantity, "SALE")
        if (!ok) {
          throw new Error(`Insufficient stock for item: ${item.name} (${item.size})`)
        }
      }

      const orderNumber = await nextOrderNumber(tx)

      return tx.order.create({
        data: {
          orderNumber,
          userId: resolvedUserId,
          isGuest: isGuest || (!resolvedUserId),
          guestEmail: (!resolvedUserId) ? (rawEmail || null) : null,
          status: "PENDING",
          paymentStatus: isManualPayment ? "PENDING_VERIFICATION" : "UNPAID",
          paymentMethod,
          depositAmount,
          total: serverTotal,
          subtotal: serverSubtotal,
          shippingCharge: serverShippingCharge,
          discount: Math.max(0, autoDiscountAmount + memberDiscount + serverCouponDiscount),
          giftCardDiscount: serverGiftCardDiscount,
          couponId: validatedCouponId || null,
          deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
          note: [note, ...items.map((i: any, n: number) => lines[n].addonText && `${i.name}: ${lines[n].addonText}`)].filter(Boolean).join(" | ") || null,
          giftWrap: giftWrap || false,
          giftMessage: giftWrap ? (giftMessage || null) : null,
          giftWrapCharge: serverGiftWrapCharge,
          customFields: customFields || undefined,
          shippingName: address.name,
          shippingPhone: address.phone,
          shippingAddress: address.fullAddress,
          shippingArea: address.area,
          shippingDistrict: address.district,
          shippingDivision: address.division,
          items: {
            create: items.map((item: any) => ({
              productId: item.productId,
              productName: item.name,
              variantId: item.variantId,
              quantity: item.quantity,
              price: lines[items.indexOf(item)].price,
              size: item.size || "Default",
              color: item.color || "Default",
            })),
          },
        },
      })
    })

    // a draft order link can only be used once
    const draftIds = items.map((i: any) => i.draftId).filter(Boolean)
    if (draftIds.length) await prisma.draftOrder.updateMany({ where: { id: { in: draftIds } }, data: { status: "COMPLETED" } })
    runWorkflows("ORDER_PLACED", { orderId: order.id, orderNumber: order.orderNumber, total: serverTotal, paymentMethod, userId: resolvedUserId, customerName: address.name, customerEmail: guestEmail || session?.user?.email || "" }).catch(() => {})

    await logAudit({ action: "order.created", entityType: "Order", entityId: order.id, after: { orderNumber: order.orderNumber, total: serverTotal, paymentMethod } })

    // Save manual payment evidence (bKash / Nagad screenshot upload)
    if (isManualPayment) {
      prisma.payment.create({
        data: {
          orderId: order.id,
          method: paymentMethod,
          status: "PENDING_VERIFICATION",
          amount: serverTotal,
          transactionId: manualTrxId || null,
          screenshotUrl: manualScreenshotUrl || null,
        },
      }).catch(() => {})
    }

    // Increment coupon usage count
    if (validatedCouponId) {
      prisma.coupon.update({ where: { id: validatedCouponId }, data: { usedCount: { increment: 1 } } }).catch(() => {})
    }

    // Deduct gift card balance
    if (validatedGiftCardId && serverGiftCardDiscount > 0) {
      try {
        const updatedGc = await prisma.giftCard.update({
          where: { id: validatedGiftCardId },
          data: { balance: { decrement: serverGiftCardDiscount } },
        })
        if (Number(updatedGc.balance) <= 0) {
          await prisma.giftCard.update({ where: { id: validatedGiftCardId }, data: { isActive: false, redeemedAt: new Date() } }).catch(() => {})
        }
        await prisma.giftCardTransaction.create({
          data: { giftCardId: validatedGiftCardId, orderId: order.id, amount: serverGiftCardDiscount, type: "REDEEM" },
        }).catch(() => {})
      } catch (gcErr) {
        console.error("Gift card deduction error:", gcErr)
      }
    }

    // Deduct loyalty points used
    if (userId && serverLoyaltyDiscount > 0) {
      const redemptionRate = Number((await prisma.setting.findUnique({ where: { key: "loyalty_redemption_rate" } }))?.value || 100)
      const pointsUsed = serverLoyaltyDiscount * redemptionRate
      prisma.loyaltyPoint.create({
        data: { userId, points: -pointsUsed, type: "REDEEMED", description: `Redeemed for order ${order.orderNumber}`, orderId: order.id },
      }).catch(() => {})
    }

    // Deduct store credit used
    if (userId && serverCreditDiscount > 0) {
      prisma.$transaction(async (tx) => {
        const credit = await tx.storeCredit.findUnique({ where: { userId: userId! } })
        if (!credit) return
        await tx.storeCredit.update({ where: { userId: userId! }, data: { balance: { decrement: serverCreditDiscount } } })
        await tx.storeCreditTransaction.create({
          data: { userId: userId!, storeCreditId: credit.id, amount: serverCreditDiscount, type: "DEBIT", reason: `Applied to order ${order.orderNumber}`, orderId: order.id },
        })
      }).catch(() => {})
    }

    // Refresh customer segments after new order (fire-and-forget)
    if (userId) {
      refreshCustomerSegments(userId).catch(() => {})
    }

    // Record affiliate conversion if referral cookie present
    const cookieStore = await cookies()
    const refCode = cookieStore.get("minibunny_ref")?.value || cookieStore.get("minibunny_ref")?.value
    if (refCode) {
      try {
        const affiliate = await prisma.affiliate.findUnique({ where: { code: refCode, isActive: true } })
        if (affiliate) {
          const commission = affiliate.commissionType === "PERCENTAGE"
            ? Math.round((serverTotal * Number(affiliate.commissionValue)) / 100)
            : Number(affiliate.commissionValue)
          await prisma.$transaction([
            prisma.affiliateConversion.create({
              data: { affiliateId: affiliate.id, orderId: order.id, orderTotal: serverTotal, commission },
            }),
            prisma.affiliate.update({
              where: { id: affiliate.id },
              data: { totalEarned: { increment: commission } },
            }),
          ])
        }
      } catch {
        // non-critical
      }
    }

    // Send Welcome Email if a new account was registered during checkout
    if (isNewUserCreated && rawEmail) {
      sendWelcomeEmail({
        to: rawEmail,
        name: address.name || "there",
      }).catch(() => {})
    }

    // Send order confirmation email (fire-and-forget)
    const toEmail = rawEmail || (isGuest ? guestEmail : (await prisma.user.findUnique({ where: { id: resolvedUserId || "" }, select: { email: true } }))?.email)
    if (toEmail) {
      sendOrderConfirmation({
        to: toEmail,
        orderNumber: order.orderNumber,
        customerName: address.name,
        items: items.map((item: any) => ({
          productName: item.name,
          size: item.size || "Default",
          color: item.color || "Default",
          quantity: item.quantity,
          price: lines[items.indexOf(item)].price,
        })),
        subtotal: serverSubtotal,
        shippingCharge: serverShippingCharge,
        discount: autoDiscountAmount,
        giftWrapCharge: serverGiftWrapCharge,
        total: serverTotal,
        paymentMethod,
        shippingName: address.name,
        shippingPhone: address.phone,
        shippingAddress: address.fullAddress,
        shippingArea: address.area,
        shippingDistrict: address.district,
        shippingDivision: address.division,
        note: note || null,
        giftWrap: giftWrap || false,
        giftMessage: giftMessage || null,
      }).catch(() => {})
    }

    // Send WhatsApp Order Confirmation to customer
    if (address.phone) {
      const itemsSummary = items
        .map((item: any) => `• ${item.name} (${item.size || "Standard"}) × ${item.quantity} - ৳${(lines[items.indexOf(item)].price * item.quantity).toLocaleString()}`)
        .join("\n")

      const waMessage = buildWhatsAppOrderConfirmation({
        customerName: address.name,
        orderNumber: order.orderNumber,
        total: serverTotal,
        paymentMethod: paymentMethod === "COD" ? "Cash on Delivery" : paymentMethod,
        itemsSummary,
        deliveryAddress: `${address.fullAddress}, ${address.area}, ${address.district}`,
      })

      sendWhatsAppMessage(address.phone, waMessage).catch(() => {})
    }

    // the bell and the admin app hear about it at once, after the customer has their answer
    after(() => syncAlerts().catch((e) => console.error("Alert sync failed", e)))

    // Send admin new-order notification (fire-and-forget)
    sendAdminNewOrder({
      orderNumber: order.orderNumber,
      customerName: address.name,
      customerEmail: isGuest ? (guestEmail || "") : (toEmail || ""),
      customerPhone: address.phone,
      items: items.map((item: any) => ({
        productName: item.name,
        size: item.size || "Default",
        color: item.color || "Default",
        quantity: item.quantity,
        price: lines[items.indexOf(item)].price,
      })),
      subtotal: serverSubtotal,
      shippingCharge: serverShippingCharge,
      discount: autoDiscountAmount + serverCouponDiscount,
      total: serverTotal,
      paymentMethod,
      shippingAddress: address.fullAddress,
      shippingArea: address.area,
      shippingDistrict: address.district,
      shippingDivision: address.division,
    }).catch(() => {})

    // Wire Brevo (fire-and-forget)
    if (toEmail) {
      brevoOrderPlaced(toEmail, {
        orderNumber: order.orderNumber,
        total: serverTotal,
        items: items.map((item: any) => ({
          productName: item.name,
          quantity: item.quantity,
          price: lines[items.indexOf(item)].price,
        })),
      }).catch(() => {})
      if (!isGuest) {
        brevoAddTags(toEmail, ["has_ordered"]).catch(() => {})
      }
    }

    // Track purchase funnel event (fire-and-forget)
    // Credit the order to the visitor's traffic source (set by TrafficTracker, 30-day cookie)
    let attr: { s?: string; c?: string } = {}
    try {
      const raw = (req.headers.get("cookie") || "").match(/(?:^|; )mb_attr=([^;]*)/)?.[1]
      if (raw) attr = JSON.parse(decodeURIComponent(raw))
    } catch {}
    prisma.funnelEvent.create({
      data: { event: "purchase", orderId: order.id, metadata: JSON.stringify({ total: serverTotal, items: items.length, source: attr.s || "DIRECT", campaign: attr.c || "" }) },
    }).catch(() => {})

    // This shopper has ordered, so stop any cart reminders for them
    prisma.abandonedCart.updateMany({
      where: {
        isRecovered: false,
        OR: [
          ...(toEmail ? [{ email: toEmail }] : []),
          ...(address.phone ? [{ phone: address.phone }] : []),
          ...(body.cartSessionId ? [{ sessionId: String(body.cartSessionId) }] : []),
        ],
      },
      data: { isRecovered: true, recoveredAt: new Date(), orderId: order.id },
    }).catch(() => {})

    // Meta Conversions API — server-side Purchase event (fire-and-forget).
    // Uses order.id as the event_id so Meta deduplicates this against the
    // client-side Pixel Purchase event fired with the same eventID.
    ;(async () => {
      const cookieHeader = req.headers.get("cookie") || ""
      const getCookie = (name: string) => cookieHeader.match(new RegExp(`${name}=([^;]+)`))?.[1] || null
      const browser = {
        clientIp: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
          || req.headers.get("x-real-ip")
          || req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
          || null,
        userAgent: req.headers.get("user-agent"),
        fbp: getCookie("_fbp"),
        fbc: getCookie("_fbc"),
      }
      await rememberMatch(order.id, browser)
      await sendMetaEvent({
        ...browser,
        eventName: "Purchase",
        eventId: order.id,
        email: toEmail,
        phone: address.phone,
        name: order.shippingName,
        city: order.shippingDistrict,
        state: order.shippingDivision,
        eventSourceUrl: `${process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com"}/order/${order.id}`,
        externalId: userId || toEmail || address.phone || null,
        customData: { currency: "BDT", value: serverTotal, content_type: "product_group", content_ids: items.map((item: any) => item.productId) },
      })
    })().catch(() => {})

    return NextResponse.json({ orderId: order.id, depositAmount })
  } catch (error: any) {
    console.error("Checkout error", error)
    const isStockError = error.message?.includes("stock") || error.message?.includes("available")
    return NextResponse.json({ error: error.message }, { status: isStockError ? 400 : 500 })
  }
}
