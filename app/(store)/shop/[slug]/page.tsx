import { cache } from "react"
import { productSeoTitle, productSeoDescription } from "@/lib/seo"
import prisma from "@/lib/prisma"
import { serialize } from "@/lib/utils"
import { notFound } from "next/navigation"
import ProductGallery from "@/components/store/ProductGallery"
import VariantSelector from "@/components/store/VariantSelector"
import PriceTag from "@/components/store/PriceTag"
import ProductCard from "@/components/store/ProductCard"
import ReviewSection from "@/components/store/ReviewSection"
import BuyerPhotos from "@/components/store/BuyerPhotos"
import { approvedFor } from "@/lib/photoReviews"
import FrequentlyBoughtTogether from "@/components/store/FrequentlyBoughtTogether"
import RecentlyViewed from "@/components/store/RecentlyViewed"
import RecordView from "@/components/store/RecordView"
import FlashSaleCountdown from "@/components/store/FlashSaleCountdown"
import SocialProof from "@/components/store/SocialProof"
import ProductAddons from "@/components/store/ProductAddons"
import SubscribeBox from "@/components/store/SubscribeBox"
import ReviewMediaGallery from "@/components/store/ReviewMediaGallery"
import ProductQA from "@/components/store/ProductQA"
import SizeQuiz from "@/components/store/SizeQuiz"
import StickyAddToCart from "@/components/store/StickyAddToCart"
import CompleteTheSet from "@/components/store/CompleteTheSet"
import SmartDeliveryEstimator from "@/components/store/SmartDeliveryEstimator"
import TrackPageView from "@/components/store/TrackPageView"
import ViewContentTracker from "@/components/store/ViewContentTracker"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Truck, RefreshCw, ShieldCheck } from "lucide-react"
import type { Metadata } from "next"
import { getActiveFlashSale, applyFlashSaleDiscount } from "@/lib/flashSale"
import Link from "next/link"

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.minibunny.com"

export const revalidate = 300 // ISR: revalidate product page every 5 minutes
export const dynamicParams = true // Allow on-demand ISR for new products

const getProduct = cache(async (slug: string) => {
  return prisma.product.findUnique({
    where: { slug: decodeURIComponent(slug), isActive: true },
    include: {
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: true,
      brand: true,
      addons: { orderBy: { sortOrder: 'asc' } },
      subscriptionPlans: { where: { isActive: true } },
    }
  }).catch(() => null)
})

// Nothing is pre-built at deploy time: each product page is built on its first visit,
// then cached and refreshed (see `revalidate`). Keeps deploys fast as the catalogue grows.
export async function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const product = await getProduct(slug)

  if (!product) return { title: "Product Not Found" }

  const image = product.images[0]?.url
  const price = Number(product.price).toLocaleString()
  const title = (product as any).seoTitle || productSeoTitle(product.name)
  const description = (product as any).seoDescription || productSeoDescription(product)
  const keywords = (product as any).seoKeywords || undefined

  return {
    title,
    description,
    keywords,
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/shop/${slug}`,
      images: image ? [{ url: image, width: 800, height: 1000, alt: product.name }] : [],
    },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : [] },
  }
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  
  const product = await getProduct(slug)

  if (!product) {
    notFound()
  }

  const [reviewAgg, flashSale, attrConfig, reviews, qas] = await Promise.all([
    prisma.review.aggregate({
      where: { productId: product.id, isApproved: true },
      _avg: { rating: true },
      _count: { rating: true },
    }).catch(() => ({ _avg: { rating: 0 }, _count: { rating: 0 } })),
    getActiveFlashSale(product.id, product.categoryId).catch(() => null),
    prisma.categoryAttributeConfig.findUnique({
      where: { categoryId: product.categoryId },
    }).catch(() => null),
    prisma.review.findMany({
      where: { productId: product.id, isApproved: true },
      include: { media: true, user: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }).catch(() => []),
    prisma.reviewQA.findMany({
      where: { productId: product.id },
      orderBy: { createdAt: 'desc' },
    }).catch(() => []),
  ])

  const salePrice = flashSale ? applyFlashSaleDiscount(Number(product.price), flashSale) : null
  const displayPrice = salePrice ?? Number(product.price)
  const hasCompareDiscount = Number(product.comparePrice) > Number(product.price)

  // Fetch related products, FBT suggestions, settings, and set bundle in parallel
  const [relatedProducts, fbtPairs, shippingSettings, bundle] = await Promise.all([
    prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { not: product.id }, isActive: true },
      take: 4,
      include: { category: true, images: true, variants: true },
    }).catch(() => []),
    prisma.frequentlyBoughtTogether.findMany({
      where: { primaryId: product.id },
      orderBy: { score: "desc" },
      take: 3,
      include: { secondary: { include: { images: { take: 1 }, variants: true } } },
    }).catch(() => []),
    prisma.setting.findMany({
      where: { key: { in: ["free_shipping_above"] } },
    }).catch(() => []),
    // "Complete the Set" bundle
    product.bundleId ? prisma.bundle.findUnique({
      where: { id: product.bundleId },
      include: {
        items: {
          orderBy: { sortOrder: "asc" },
          include: {
            product: {
              select: {
                id: true, name: true, slug: true, price: true,
                images: { take: 1, orderBy: { sortOrder: "asc" } },
                variants: true,
              },
            },
          },
        },
      },
    }).catch(() => null) : Promise.resolve(null),
  ])

  const settingsMap = Object.fromEntries(shippingSettings.map((s: any) => [s.key, s.value]))
  const freeShippingThreshold = settingsMap.free_shipping_above ? Number(settingsMap.free_shipping_above) : 2000

  let setBundle = serialize(bundle) as any
  if (!setBundle && relatedProducts.length > 0) {
    setBundle = {
      id: "dynamic-set",
      discountPct: 10,
      items: serialize(relatedProducts.slice(0, 2)).map((rp: any) => ({
        id: rp.id,
        product: rp,
      })),
    }
  }

  const productUrl = `${SITE_URL}/shop/${product.slug}`
  const priceValidUntil = new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString().slice(0, 10)

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || "",
    image: product.images.map((i) => i.url),
    sku: product.variants[0]?.sku || product.id,
    url: productUrl,
    brand: { "@type": "Brand", name: product.brand?.name || "Mini Bunny" },
    category: product.category?.name || undefined,
    ...(reviewAgg._count.rating > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: (reviewAgg._avg.rating || 0).toFixed(1),
        reviewCount: reviewAgg._count.rating,
      },
    }),
    ...(reviews.length > 0 && {
      review: reviews.slice(0, 10).map((r) => ({
        "@type": "Review",
        author: { "@type": "Person", name: (r as any).user?.name || "Verified Buyer" },
        reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
        ...(r.comment && { reviewBody: r.comment }),
        datePublished: r.createdAt.toISOString().slice(0, 10),
      })),
    }),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "BDT",
      lowPrice: Number(product.price),
      highPrice: hasCompareDiscount ? Number(product.comparePrice) : Number(product.price),
      offerCount: product.variants.length || 1,
      priceValidUntil,
      itemCondition: "https://schema.org/NewCondition",
      availability: product.variants.some((v) => v.stock > 0)
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: productUrl,
      seller: { "@type": "Organization", name: product.brand?.name || "Mini Bunny", url: SITE_URL },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: {
          "@type": "MonetaryAmount",
          value: 60,
          currency: "BDT",
          ...(freeShippingThreshold && { freeShippingThreshold: { "@type": "MonetaryAmount", value: freeShippingThreshold, currency: "BDT" } }),
        },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "BD" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 5, unitCode: "DAY" },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/ReturnShippingFees",
        applicableCountry: "BD",
      },
    },
  }

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop` },
      ...(product.category ? [{ "@type": "ListItem", position: 3, name: product.category.name, item: `${SITE_URL}/shop?category=${product.category.slug}` }] : []),
      { "@type": "ListItem", position: product.category ? 4 : 3, name: product.name, item: productUrl },
    ],
  }

  return (
    <div className="bg-bunny-bg">
      {product.images[0]?.url && (
        <link rel="preload" as="image" href={product.images[0].url} fetchPriority="high" />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <RecordView product={{ id: product.id, name: product.name, slug: product.slug, price: displayPrice, image: product.images[0]?.url }} />
      <TrackPageView productId={product.id} />
      <ViewContentTracker product={{ id: product.id, name: product.name, price: displayPrice, category: product.category?.name }} />

      {/* Breadcrumb - Minimal */}
      <div className="container mx-auto py-6 text-[11px] uppercase tracking-widest text-bunny-text-muted">
        <a href="/" className="hover:text-bunny-blue transition-colors">Home</a>
        <span className="mx-2">/</span>
        <a href="/shop" className="hover:text-bunny-blue transition-colors">Shop</a>
        <span className="mx-2">/</span>
        <a href={`/shop?category=${product.category?.slug}`} className="hover:text-bunny-blue transition-colors">{product.category?.name}</a>
        <span className="mx-2">/</span>
        <span className="text-bunny-text font-bold">{product.name}</span>
      </div>

      <div className="container mx-auto pb-16 md:pb-24">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-14">
          
          {/* Image Gallery - Split layout on desktop, stacked on mobile */}
          <div className="w-full lg:w-1/2 min-w-0">
            <ProductGallery images={serialize(product.images)} videoUrl={(product as any).videoUrl} />
          </div>

          {/* Product Info */}
          <div className="w-full lg:w-1/2 flex flex-col lg:pt-4 lg:sticky lg:top-20 h-max">

            {/* Title & Price */}
            <div className="mb-8">
              {product.brand && (
                <Link href={`/brands/${product.brand.slug}`} className="inline-block mb-3 text-xs font-bold uppercase tracking-widest text-bunny-text-muted hover:text-bunny-blue transition-colors border border-bunny-border rounded-full px-3 py-1">
                  {product.brand.name}
                </Link>
              )}
              <h1 className="text-3xl lg:text-4xl font-heading font-bold text-bunny-navy mb-2 leading-tight">{product.name}</h1>
              {reviewAgg._count.rating > 0 && (
                <div className="flex items-center gap-2 mb-4 text-sm text-bunny-text-muted">
                  <span className="text-bunny-blue font-bold">★ {(reviewAgg._avg.rating || 0).toFixed(1)}</span>
                  <span>({reviewAgg._count.rating} review{reviewAgg._count.rating === 1 ? "" : "s"})</span>
                </div>
              )}
              <div className="flex items-center gap-4">
                <PriceTag price={Number(product.price)} sale={flashSale ? serialize(flashSale) : null} />
                {(hasCompareDiscount || (flashSale && Number(product.price) !== displayPrice)) && (
                  <span className="font-mono text-lg text-bunny-text-muted line-through">
                    ৳{Number(hasCompareDiscount ? product.comparePrice : product.price).toLocaleString()}
                  </span>
                )}
                {flashSale && (
                  <span className="bg-bunny-error text-white px-2 py-1 text-xs font-bold rounded uppercase tracking-widest">
                    {flashSale.discountType === "PERCENTAGE"
                      ? `${flashSale.discountValue}% off`
                      : `৳${flashSale.discountValue} off`}
                  </span>
                )}
                {!flashSale && hasCompareDiscount && (
                  <span className="bg-bunny-error/10 text-bunny-error px-2 py-1 text-xs font-bold rounded uppercase tracking-widest">Sale</span>
                )}
              </div>
              {flashSale && (
                <div className="mt-4">
                  <FlashSaleCountdown
                    saleName={flashSale.name}
                    discountLabel={flashSale.discountType === "PERCENTAGE"
                      ? `${flashSale.discountValue}% off`
                      : `৳${flashSale.discountValue} off`}
                    endsAt={flashSale.endsAt.toISOString()}
                  />
                </div>
              )}
            </div>

            {/* Social proof */}
            <SocialProof productId={product.id} />

            {/* Size quiz */}
            <SizeQuiz />

            {/* Selectors */}
            <VariantSelector
              product={serialize(product)}
              flashSale={flashSale ? serialize(flashSale) : null}
              attr1Label={attrConfig?.attr1Label || "Size"}
              attr2Label={attrConfig?.attr2Label || "Color"}
              categoryId={product.categoryId}
              sizeChartImage={product.sizeChartImage || null}
            />

            {/* Complete the Set */}
            {setBundle && setBundle.items?.length > 0 && (
              <CompleteTheSet
                bundle={setBundle}
                primaryName={product.name}
                primaryPrice={displayPrice}
                primaryColors={Array.from(new Set(product.variants.map((v: any) => v.color).filter(Boolean)))}
              />
            )}

            {/* Smart Delivery Countdown & Free Shipping Estimator */}
            <div className="mt-6">
              <SmartDeliveryEstimator
                subtotal={displayPrice}
                freeShippingThreshold={freeShippingThreshold || 2000}
              />
            </div>

            {/* Product Add-ons */}
            {product.subscriptionPlans.length > 0 && (
              <SubscribeBox plans={serialize(product.subscriptionPlans).map((s: any) => ({ ...s, discountPct: Number(s.discountPct) }))} variants={serialize(product.variants)} />
            )}
            {product.addons.length > 0 && (
              <ProductAddons addons={serialize(product.addons)} productId={product.id} />
            )}

            {/* Accordions for extra info */}
            <div className="mt-12 border-t border-bunny-border">
              <Accordion defaultValue={["details"]} className="w-full">
                
                <AccordionItem value="details" className="border-bunny-border">
                  <AccordionTrigger className="text-sm font-bold uppercase tracking-widest hover:text-bunny-blue hover:no-underline">Details</AccordionTrigger>
                  <AccordionContent>
                    <div className="prose prose-sm text-bunny-text-muted max-w-none" dangerouslySetInnerHTML={{ __html: product.description || "No description provided." }} />
                    {product.tags && (
                      <div className="flex flex-wrap gap-2 mt-6">
                        {product.tags.split(',').map((tag: string) => (
                          <span key={tag.trim()} className="px-3 py-1 bg-bunny-muted text-xs text-bunny-text-muted rounded-full border border-bunny-border">{tag.trim()}</span>
                        ))}
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="delivery" className="border-bunny-border">
                  <AccordionTrigger className="text-sm font-bold uppercase tracking-widest hover:text-bunny-blue hover:no-underline">Delivery & Returns</AccordionTrigger>
                  <AccordionContent className="space-y-4 text-sm text-bunny-text-muted">
                    <div className="flex items-start gap-3">
                      <Truck className="w-5 h-5 text-bunny-blue shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-bunny-text">Standard Delivery</p>
                        <p>Delivered within 3–5 working days.{freeShippingThreshold ? ` Free on orders above ৳${freeShippingThreshold.toLocaleString()}.` : ""}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <RefreshCw className="w-5 h-5 text-bunny-blue shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-bunny-text">Hassle-Free Returns</p>
                        <p>Return any unworn item within 7 days of delivery.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="w-5 h-5 text-bunny-blue shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold text-bunny-text">Secure Checkout</p>
                        <p>We accept bKash, Nagad, and Cash on Delivery.</p>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="reviews" className="border-bunny-border">
                  <AccordionTrigger className="text-sm font-bold uppercase tracking-widest hover:text-bunny-blue hover:no-underline">
                    Reviews {reviewAgg._count.rating > 0 && `(${reviewAgg._count.rating})`}
                  </AccordionTrigger>
                  <AccordionContent>
                    <ReviewMediaGallery reviews={serialize(reviews)} />
                    <BuyerPhotos reviews={await approvedFor(product.id)} />
                    <ReviewSection productId={product.id} />
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="qa" className="border-bunny-border">
                  <AccordionTrigger className="text-sm font-bold uppercase tracking-widest hover:text-bunny-blue hover:no-underline">
                    Questions & Answers {qas.length > 0 && `(${qas.length})`}
                  </AccordionTrigger>
                  <AccordionContent>
                    <ProductQA productId={product.id} qas={serialize(qas)} />
                  </AccordionContent>
                </AccordionItem>

              </Accordion>
            </div>
            
          </div>
        </div>

        {/* Frequently Bought Together */}
        {fbtPairs.length > 0 && (
          <FrequentlyBoughtTogether
            primary={{ id: product.id, name: product.name, slug: product.slug, price: displayPrice, images: serialize(product.images).map((img: any) => ({ url: img.url, alt: img.alt ?? undefined })), variants: serialize(product.variants) }}
            suggestions={fbtPairs.map((p: any) => ({ id: p.secondary.id, name: p.secondary.name, slug: p.secondary.slug, price: Number(p.secondary.price), images: serialize(p.secondary.images), variants: serialize(p.secondary.variants) }))}
          />
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-24 md:mt-32">
            <h2 className="text-2xl md:text-3xl font-heading font-bold text-bunny-navy mb-10 text-center">Complete The Look</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
              {serialize(relatedProducts).map((p: any) => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        )}

        {/* Recently Viewed */}
        <div className="mt-24 md:mt-32">
          <RecentlyViewed currentProductId={product.id} />
        </div>
      </div>

      {/* Sticky mobile add-to-cart */}
      <StickyAddToCart
        productName={product.name}
        price={displayPrice}
        image={product.images[0]?.url}
      />
    </div>
  )
}
