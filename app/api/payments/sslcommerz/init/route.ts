import { getIntegration } from "@/lib/integrations"
import { NextResponse } from "next/server"
import prisma from "@/lib/prisma"
import { APP_URL } from "@/lib/appUrl"

export async function POST(req: Request) {
  const { orderId } = await req.json()
  const order = await prisma.order.findUnique({
    where: { id: orderId ?? "" },
    include: { user: true },
  })
  if (!order || order.paymentMethod !== "SSLCOMMERZ" || order.paymentStatus !== "UNPAID") {
    return NextResponse.json({ error: "Order not found" }, { status: 404 })
  }

  const storeId = await getIntegration("ssl_store_id")
  const storePassword = await getIntegration("ssl_store_password")
  const mode = (await getIntegration("ssl_mode")) || "sandbox"
  const apiUrl =
    mode === "live"
      ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
      : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php"

  const base = APP_URL
  const params = new URLSearchParams({
    store_id: storeId!,
    store_passwd: storePassword!,
    total_amount: order.total.toString(),
    currency: "BDT",
    tran_id: orderId,
    success_url: `${base}/api/payments/sslcommerz/success`,
    fail_url: `${base}/api/payments/sslcommerz/fail`,
    cancel_url: `${base}/api/payments/sslcommerz/cancel`,
    ipn_url: `${base}/api/payments/sslcommerz/ipn`,
    cus_name: order.shippingName,
    cus_email: order.user?.email ?? "guest@example.com",
    cus_phone: order.shippingPhone,
    cus_add1: order.shippingAddress,
    cus_city: (order as any).shippingCity ?? order.shippingDistrict ?? "Dhaka",
    cus_country: "Bangladesh",
    shipping_method: "Courier",
    product_name: `Order ${order.orderNumber}`,
    product_category: "General",
    product_profile: "general",
    value_a: orderId,
  })

  const res = await fetch(apiUrl, { method: "POST", body: params })
  const data = await res.json()

  if (data.status !== "SUCCESS") {
    return NextResponse.json({ error: data.failedreason ?? "SSLCommerz init failed" }, { status: 500 })
  }

  return NextResponse.json({ GatewayPageURL: data.GatewayPageURL })
}
