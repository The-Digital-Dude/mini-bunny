import { getAuthProviders } from "@/lib/authProviders"
import AppBanner from "@/components/store/AppBanner";
import { getContent } from "@/lib/siteContentServer"
import { StoreInfoProvider } from "@/components/store/StoreInfo"
import { DesignProvider } from "@/components/store/Design"
import { parseDesign } from "@/lib/design"
import { FONT_FAMILIES } from "@/lib/designFonts"
export const revalidate = 300 // ISR: cache store layout and revalidate every 5 minutes

import Navbar from "@/components/store/Navbar";
import Footer from "@/components/store/Footer";
import BottomNav from "@/components/store/BottomNav";
import { CompareBar } from "@/components/store/CompareBar";
import WishlistSync from "@/components/store/WishlistSync";
import AbandonedCartTracker from "@/components/store/AbandonedCartTracker";
import MetaPixelTracker from "@/components/MetaPixelTracker";
import TagManager from "@/components/store/TagManager";
import TrafficTracker from "@/components/store/TrafficTracker";
import FloatingWhatsApp from "@/components/store/FloatingWhatsApp";
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { getActiveFlashSaleBatch, applyFlashSaleDiscount } from "@/lib/flashSale";

const SETTING_KEYS = [
  "free_shipping_above",
  "store_name",
  "store_tagline",
  "store_description",
  "support_email",
  "support_phone",
  "social_facebook",
  "social_instagram",
  "social_tiktok",
  "meta_pixel_id",
  "gtm_id",
  "design",
]

export async function generateMetadata() {
  const row = await prisma.setting.findUnique({ where: { key: "design" } }).catch(() => null)
  const { favicon } = parseDesign(row?.value)
  return favicon ? { icons: { icon: favicon, apple: favicon } } : {}
}

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const now = new Date()
  const [settings, categories, sitewideSale] = await Promise.all([
    prisma.setting.findMany({ where: { key: { in: SETTING_KEYS } } }).catch(() => []),
    prisma.category.findMany({
      where: { isActive: true, showOnNavbar: true, parentId: null },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true, name: true, slug: true,
        children: {
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, slug: true }
        }
      },
    }).catch(() => []),
    prisma.flashSale.findFirst({
      where: { scope: "SITEWIDE", isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      orderBy: { createdAt: "desc" },
    }).catch(() => null),
  ])

  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]))
  const freeShippingThreshold = settingsMap.free_shipping_above ? parseInt(settingsMap.free_shipping_above, 10) : null
  // no Pixel while developing, so test visits are not reported to Meta
  const metaPixelId = process.env.NODE_ENV !== "production" ? "" : settingsMap.meta_pixel_id ?? process.env.NEXT_PUBLIC_META_PIXEL_ID ?? ""

  const branding = {
    storeName: settingsMap.store_name || "Mini Bunny",
    storeTagline: settingsMap.store_tagline || "Quality is our main priority",
    storeDescription:
      settingsMap.store_description ||
      "Premium baby and kids clothing store. Soft, organic, infant-safe fabrics made with love for your little ones.",
    supportEmail: settingsMap.support_email || "",
    supportPhone: settingsMap.support_phone || "",
    socialFacebook: settingsMap.social_facebook || "",
    socialInstagram: settingsMap.social_instagram || "",
    socialTiktok: settingsMap.social_tiktok || "",
  }

  const [storeContent, giftContent, sizeContent, chat, topbar] = await Promise.all([getContent("store"), getContent("gifts"), getContent("sizes"), getContent("chat"), getContent("topbar")])
  const storeInfo = {
    sizes: sizeContent.clothing.filter((r: any) => r.size),
    chat,
    whatsapp: storeContent.whatsapp,
    deliveryDhaka: storeContent.deliveryDhaka,
    deliveryOutside: storeContent.deliveryOutside,
    ages: storeContent.ages,
    providers: await getAuthProviders(),
    signIn: {
      loginImage: storeContent.loginImage, loginTitle: storeContent.loginTitle, loginText: storeContent.loginText,
      registerImage: storeContent.registerImage, registerTitle: storeContent.registerTitle, registerText: storeContent.registerText,
    },
    giftWrap: {
      enabled: settingsMap.gift_wrap_enabled === "true",
      charge: Number(settingsMap.gift_wrap_charge || 50),
      text: giftContent.wrapText,
      messages: giftContent.messages.map((m: any) => m.text).filter(Boolean),
    },
  }

  return (
    <StoreInfoProvider value={storeInfo}>
    <DesignProvider value={parseDesign(settingsMap.design)} fonts={FONT_FAMILIES}>
    <div className="min-h-screen flex flex-col bg-bunny-bg text-bunny-text">
      <TagManager ids={settingsMap.gtm_id || ""} />
      {metaPixelId && (
        <>
          {/* Meta Pixel base code */}
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq.disablePushState=true;fbq('init','${metaPixelId}');fbq('track','PageView');`,
            }}
          />
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: "none" }}
              src={`https://www.facebook.com/tr?id=${metaPixelId}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
          <Suspense fallback={null}>
            <MetaPixelTracker />
          </Suspense>
        </>
      )}
      <TrafficTracker />
      <div className="shop-chrome contents">
      <Navbar
        topBar={topbar}
        freeShippingThreshold={freeShippingThreshold}
        storeName={branding.storeName}
        storeTagline={branding.storeTagline}
        categories={categories}
        activeFlashSale={sitewideSale ? {
          name: sitewideSale.name,
          discountType: sitewideSale.discountType,
          discountValue: Number(sitewideSale.discountValue),
          endsAt: sitewideSale.endsAt.toISOString(),
        } : null}
      />
      </div>
      <WishlistSync />
      <AbandonedCartTracker />
      <main className="flex-1 pb-16 md:pb-0">
        {children}
      </main>
      <div className="shop-chrome contents">
      <Footer branding={branding} categories={categories} />
      <CompareBar />
      <BottomNav />
      <FloatingWhatsApp />
      <AppBanner />
      </div>
    </div>
    </DesignProvider>
    </StoreInfoProvider>
  );
}
