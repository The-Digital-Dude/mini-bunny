import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Outfit, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Toaster } from "sonner";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Analytics from "@/components/Analytics";
import prisma from "@/lib/prisma";
import NextTopLoader from "nextjs-toploader";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-heading" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-mono" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com"

export const revalidate = 300 // ISR: revalidate root metadata every 5 minutes

export const viewport: Viewport = {
  themeColor: "#1F74B2",
  width: "device-width",
  initialScale: 1,
}

export async function generateMetadata(): Promise<Metadata> {
  let siteTitle = "Mini Bunny | Made with Love for Little Ones"
  let siteDescription = "Premium baby and kids clothing in Bangladesh. Shop organic cotton rompers, sleepsuits, baby sets, and essentials. Free delivery above ৳2000."
  let storeName = "Mini Bunny"
  let googleCodes = ""

  try {
    const settings = await prisma.setting.findMany({
      where: { key: { in: ["meta_title", "meta_description", "store_name", "google_site_verification"] } },
    })
    const map = Object.fromEntries(settings.map((s) => [s.key, s.value]))
    if (map["meta_title"]) siteTitle = map["meta_title"]
    if (map["meta_description"]) siteDescription = map["meta_description"]
    if (map["store_name"]) storeName = map["store_name"]
    googleCodes = map["google_site_verification"] || ""
  } catch { /* DB unavailable — use defaults */ }

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: siteTitle,
      template: `%s | ${storeName}`,
    },
    description: siteDescription,
    keywords: ["Bangladesh baby clothing", "kids clothing Bangladesh", "baby rompers BD", `${storeName} baby`, "newborn clothes", "toddler wear", "baby sleepsuits", "organic baby clothes Bangladesh"],
    authors: [{ name: storeName }],
    creator: storeName,
    openGraph: {
      type: "website",
      locale: "en_BD",
      url: SITE_URL,
      siteName: storeName,
      title: siteTitle,
      description: siteDescription,
      images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: `${storeName} Baby & Kids` }],
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description: siteDescription,
      images: ["/og-image.jpg"],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" },
    },
    verification: {
      // each Google account that verifies the site has its own code, so all are listed
      google: [process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "QEPFzdJXen7lrD9nntkbv-ylTtE-a-NPIG6wKfRewVw", ...googleCodes.split(/[\s,]+/).filter(Boolean)],
    },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let storeName = "Mini Bunny"
  let supportEmail = ""
  let supportPhone = ""
  let sameAs: string[] = []

  try {
    const settings = await prisma.setting.findMany({
      where: { key: { in: ["store_name", "support_email", "support_phone", "social_facebook", "social_instagram", "social_tiktok"] } },
    })
    const map = Object.fromEntries(settings.map((s) => [s.key, s.value]))
    if (map.store_name) storeName = map.store_name
    if (map.support_email) supportEmail = map.support_email
    if (map.support_phone) supportPhone = map.support_phone
    sameAs = [map.social_facebook, map.social_instagram, map.social_tiktok].filter(Boolean)
  } catch { /* DB unavailable — use defaults */ }

  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: storeName,
    url: SITE_URL,
    logo: `${SITE_URL}/logo-icon.png`,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      ...(supportEmail && { email: supportEmail }),
      ...(supportPhone && { telephone: supportPhone }),
      availableLanguage: ["English", "Bengali"],
    },
    sameAs,
  }

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: storeName,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?search={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  }

  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", sans.variable, outfit.variable, spaceGrotesk.variable)}>
      <head>
        <link rel="preconnect" href="https://mjkrvbtqbfomhfqjhbny.supabase.co" crossOrigin="" />
        <link rel="dns-prefetch" href="https://mjkrvbtqbfomhfqjhbny.supabase.co" />
      </head>
      <body suppressHydrationWarning className="antialiased text-bunny-text bg-bunny-bg selection:bg-bunny-pink/20 selection:text-bunny-blue-900">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <NextTopLoader
          color="#1F74B2"
          initialPosition={0.12}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 12px #1F74B2, 0 0 6px #1F74B2"
          zIndex={99999}
        />
        <VercelAnalytics />
        <SpeedInsights />
        <Analytics />
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
