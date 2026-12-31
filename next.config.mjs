/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // phones get a smaller copy of each picture; copies are kept for a month
    minimumCacheTTL: 2678400,
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256, 384],
    remotePatterns: [
      // Cloudflare Custom CDN
      {
        protocol: "https",
        hostname: "cdn.**",
      },
      {
        protocol: "https",
        hostname: "images.**",
      },
      // Supabase Storage (direct fallback)
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      // Unsplash fallback
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      // Generic fallback
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  async rewrites() {
    return {
      // per-category search titles without making the shop page slower
      beforeFiles: [{ source: "/shop", has: [{ type: "query", key: "category", value: "(?<slug>[a-z0-9-]+)" }], destination: "/shop-category/:slug" }],
    }
  },
  async headers() {
    return [
      {
        // Cache static media and fonts aggressively at Cloudflare edge
        source: "/:all*(svg|jpg|jpeg|png|webp|avif|ico|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, s-maxage=31536000, immutable",
          },
        ],
      },
    ]
  },
};

export default nextConfig;
