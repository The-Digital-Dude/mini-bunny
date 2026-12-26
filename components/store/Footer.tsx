import Link from "next/link";
import { Mail, Phone, MessageCircle, Share2, Music } from "lucide-react";
import NewsletterForm from "./NewsletterForm";
import BunnyLogo from "./BunnyLogo";

type Branding = {
  storeName: string
  storeTagline: string
  storeDescription: string
  supportEmail: string
  supportPhone: string
  socialFacebook: string
  socialInstagram: string
  socialTiktok: string
}

type FooterCategory = { id: string; name: string; slug: string }

export default function Footer({
  branding,
  categories = [],
}: {
  branding?: Partial<Branding>
  categories?: FooterCategory[]
}) {
  const storeName = branding?.storeName || "Mini Bunny"
  const storeDescription =
    branding?.storeDescription ||
    "Premium baby and kids clothing in Bangladesh. Made with Love for Little Ones with 100% organic cotton."
  const supportEmail = branding?.supportEmail || ""
  const supportPhone = branding?.supportPhone || ""
  const socialFacebook = branding?.socialFacebook
  const socialInstagram = branding?.socialInstagram
  const socialTiktok = branding?.socialTiktok
  const shopCategories = categories.slice(0, 4)

  return (
    <footer className="bg-[var(--c-navy,#0D4478)] text-white pt-16 pb-8">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">

          {/* About */}
          <div className="space-y-4">
            <BunnyLogo showTagline={true} inverted />
            <p className="text-sm text-[var(--c-line,#D4ECFD)] leading-relaxed max-w-xs pt-1">
              {storeDescription}
            </p>
            <div className="flex gap-4 pt-2">
              {socialFacebook && (
                <a href={socialFacebook} target="_blank" rel="noopener noreferrer" aria-label="Follow us on Facebook" className="w-10 h-10 rounded-full bg-white text-[var(--c-navy,#0D4478)] flex items-center justify-center hover:bg-bunny-blue hover:text-white transition-colors shadow-sm">
                  <Share2 className="w-5 h-5" />
                </a>
              )}
              {socialInstagram && (
                <a href={socialInstagram} target="_blank" rel="noopener noreferrer" aria-label="Follow us on Instagram" className="w-10 h-10 rounded-full bg-white text-[var(--c-navy,#0D4478)] flex items-center justify-center hover:bg-bunny-blue hover:text-white transition-colors shadow-sm">
                  <MessageCircle className="w-5 h-5" />
                </a>
              )}
              {socialTiktok && (
                <a href={socialTiktok} target="_blank" rel="noopener noreferrer" aria-label="Follow us on TikTok" className="w-10 h-10 rounded-full bg-white text-[var(--c-navy,#0D4478)] flex items-center justify-center hover:bg-bunny-blue hover:text-white transition-colors shadow-sm">
                  <Music className="w-5 h-5" />
                </a>
              )}
            </div>
          </div>

          {/* Shop */}
          <div className="space-y-4">
            <h4 className="font-bold uppercase tracking-wider text-sm">Shop</h4>
            <ul className="space-y-2 text-sm text-[var(--c-line,#D4ECFD)]">
              <li><Link href="/shop" prefetch={false} className="hover:text-white hover:underline transition-colors">All Products</Link></li>
              {shopCategories.map((cat) => (
                <li key={cat.id}>
                  <Link href={`/shop?category=${cat.slug}`} prefetch={false} className="hover:text-white hover:underline transition-colors">{cat.name}</Link>
                </li>
              ))}
              <li><Link href="/shop?sort=newest" prefetch={false} className="hover:text-white hover:underline transition-colors">New Arrivals</Link></li>
              <li><Link href="/shop?sale=true" prefetch={false} className="hover:text-white hover:underline transition-colors">Sale</Link></li>
            </ul>
          </div>

          {/* Help */}
          <div className="space-y-4">
            <h4 className="font-bold uppercase tracking-wider text-sm">Help</h4>
            <ul className="space-y-2 text-sm text-[var(--c-line,#D4ECFD)]">
              <li><Link href="/gift-cards" prefetch={false} className="hover:text-white hover:underline transition-colors">Gift Cards</Link></li>
              <li><Link href="/track" prefetch={false} className="hover:text-white hover:underline transition-colors">Track Order</Link></li>
              <li><Link href="/faq" prefetch={false} className="hover:text-white hover:underline transition-colors">FAQ & Shipping</Link></li>
              <li><Link href="/returns" prefetch={false} className="hover:text-white hover:underline transition-colors">Returns & Exchanges</Link></li>
              <li><Link href="/size-guide" prefetch={false} className="hover:text-white hover:underline transition-colors">Size Guide</Link></li>
              <li><Link href="/contact" prefetch={false} className="hover:text-white hover:underline transition-colors">Contact Us</Link></li>
            </ul>
          </div>

          {/* Contact / Newsletter */}
          <div className="space-y-4">
            <h4 className="font-bold uppercase tracking-wider text-sm">Join The Club</h4>
            <p className="text-sm text-[var(--c-line,#D4ECFD)]">Subscribe for 10% off your first order and exclusive access to new drops.</p>
            <NewsletterForm />
            <div className="pt-4 space-y-2 text-sm text-[var(--c-line,#D4ECFD)]">
              {supportEmail && <p className="flex items-center gap-2 min-w-0 break-all"><Mail className="w-4 h-4 shrink-0" /> {supportEmail}</p>}
              {supportPhone && <p className="flex items-center gap-2"><Phone className="w-4 h-4" /> {supportPhone}</p>}
            </div>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-white/20 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-2 text-xs text-[var(--c-line,#D4ECFD)] text-center md:text-left">
            <p>
              &copy; {new Date().getFullYear()} {storeName}. Made in Bangladesh 🇧🇩. All rights reserved.
            </p>
            <span className="hidden sm:inline text-white/40">·</span>
            <p>
              Developed with <span className="text-rose-500">❤️</span> by{" "}
              <a
                href="https://digitaldude.co.uk"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-white hover:text-white transition-colors underline decoration-dotted underline-offset-2"
              >
                The Digital Dude
              </a>
            </p>
          </div>
          <div className="flex gap-4 items-center">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--c-line,#D4ECFD)]">Payments:</span>
            <div className="flex gap-2 text-xs font-mono font-medium text-[var(--c-navy,#0D4478)] bg-white px-2 py-1 rounded">bKash</div>
            <div className="flex gap-2 text-xs font-mono font-medium text-[var(--c-navy,#0D4478)] bg-white px-2 py-1 rounded">Nagad</div>
            <div className="flex gap-2 text-xs font-mono font-medium text-[var(--c-navy,#0D4478)] bg-white px-2 py-1 rounded">COD</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
