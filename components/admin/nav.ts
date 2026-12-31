/** The one list of admin pages: sidebar, bottom bar, tabs, Ctrl+K and breadcrumbs all read it. */
import {
  Building2, Calculator, FileUp, Handshake, SquarePen, Activity, Archive, Award, BadgePercent, Banknote, BarChart3, Barcode, Bell, BookOpen, Boxes, CalendarCheck, CalendarClock, ClipboardList, Coins, CreditCard, Crown, Download, FileText, FilePen, Gift, Globe, History, Home, Image, Inbox, Layers, LayoutGrid, Link2, ListChecks, Mail, MailCheck, MailOpen, Map, Megaphone, MessageCircle, MessagesSquare, Package, PackageCheck, PackagePlus, PhoneCall, PackageSearch, PieChart, Plus, Printer, Receipt, RefreshCw, Repeat, RotateCcw, Route, Ruler, Settings, ShieldAlert, ShoppingBag, ShoppingCart, SlidersHorizontal, Star, Store, Tag, Tags, Ticket, TrendingUp, Truck, Upload, UserPlus, Users, UsersRound, Wallet, Warehouse, Workflow, Zap, HelpCircle, Newspaper, Percent, Send, Bike, ScrollText, type LucideIcon,
} from "lucide-react"

export type BadgeKey = "pendingOrders" | "pendingReturns" | "pendingGiftCards" | "stockAlerts" | "inbox"

export interface NavPage {
  href: string
  label: string
  icon: LucideIcon
  badge?: BadgeKey
  /** extra words Ctrl+K should match */
  keywords?: string
}

export interface NavEntry extends NavPage {
  /** merged pages: shown as a tab bar; the first tab is the entry's own href */
  tabs?: NavPage[]
  /** other paths that belong to this entry */
  also?: string[]
}

export interface NavGroup {
  label: string
  icon: LucideIcon
  entries: NavEntry[]
  /** the group's entries themselves form a tab bar */
  tabbed?: boolean
}

export const DAILY: NavEntry[] = [
  { href: "/admin", label: "Home", icon: Home, keywords: "dashboard today" },
  {
    href: "/admin/orders", label: "Orders", icon: ShoppingCart, badge: "pendingOrders",
    tabs: [
      { href: "/admin/orders", label: "All orders", icon: ShoppingCart, badge: "pendingOrders" },
      { href: "/admin/orders/confirm", label: "To confirm", icon: PhoneCall, keywords: "call pending verify queue" },
      { href: "/admin/draft-orders", label: "Draft orders", icon: FilePen },
      { href: "/admin/returns", label: "Returns", icon: RotateCcw, badge: "pendingReturns", keywords: "exchange refund" },
      { href: "/admin/gifts", label: "Gift orders", icon: Gift, keywords: "wrap" },
      { href: "/admin/orders/import", label: "Import orders", icon: Upload, keywords: "csv sheet" },
    ],
  },
  { href: "/admin/pos", label: "New sale", icon: PackagePlus, also: ["/admin/orders/new"], keywords: "pos counter create order" },
  {
    href: "/admin/products", label: "Products", icon: ShoppingBag,
    tabs: [
      { href: "/admin/products", label: "All products", icon: ShoppingBag },
      { href: "/admin/bulk-prices", label: "Bulk prices", icon: Calculator },
      { href: "/admin/products/import", label: "Import products", icon: FileUp, keywords: "csv" },
    ],
  },
  {
    href: "/admin/customers", label: "Customers", icon: Users,
    tabs: [
      { href: "/admin/customers", label: "All customers", icon: Users },
      { href: "/admin/follow-ups", label: "Follow-ups today", icon: PhoneCall, keywords: "call whatsapp chase daily" },
      { href: "/admin/buyers", label: "Buyer groups", icon: UserPlus, keywords: "win back repeat vip quiet coupon" },
      { href: "/admin/points", label: "Buyer points", icon: Banknote, keywords: "loyalty reward messages" },
      { href: "/admin/photo-reviews", label: "Photo reviews", icon: Users, keywords: "review picture approve" },
      { href: "/admin/dues", label: "Customer dues", icon: Banknote, keywords: "owe credit" },
      { href: "/admin/fraud-checker", label: "Fraud check", icon: ShieldAlert, keywords: "phone number risk" },
      { href: "/admin/customers/import", label: "Import customers", icon: UserPlus },
    ],
  },
  {
    href: "/admin/contact", label: "Inbox", icon: Inbox, badge: "inbox",
    tabs: [
      { href: "/admin/contact", label: "Messages", icon: MailOpen, keywords: "contact inquiries" },
      { href: "/admin/qa", label: "Questions", icon: HelpCircle },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/abandoned-carts", label: "Abandoned carts", icon: Archive },
      { href: "/admin/stock-alerts", label: "Back-in-stock requests", icon: MailCheck },
    ],
  },
]

export const GROUPS: NavGroup[] = [
  {
    label: "Delivery", icon: Package, tabbed: true,
    entries: [
      { href: "/admin/delivery", label: "Parcels", icon: PackageCheck, keywords: "shipping tracking" },
      { href: "/admin/courier-hub", label: "Steadfast", icon: Truck, keywords: "courier pickup" },
      { href: "/admin/carrybee-hub", label: "Carrybee", icon: Bike, keywords: "courier" },
      { href: "/admin/cod", label: "COD money", icon: Wallet, keywords: "cash on delivery payout" },
      { href: "/admin/shipping-labels", label: "Parcel labels", icon: Printer, keywords: "shipping print" },
    ],
  },
  {
    label: "Stock", icon: Warehouse,
    entries: [
      { href: "/admin/inventory", label: "Stock levels", icon: Boxes, badge: "stockAlerts", keywords: "inventory" },
      { href: "/admin/reorder", label: "Reorder", icon: RefreshCw },
      { href: "/admin/purchase-orders", label: "Purchase orders", icon: ClipboardList },
      { href: "/admin/suppliers", label: "Suppliers", icon: Store },
      { href: "/admin/labels", label: "Product barcodes", icon: Barcode, keywords: "labels print" },
      { href: "/admin/audit-log?entity=ProductVariant", label: "Stock history", icon: History },
      { href: "/admin/locations", label: "Warehouses", icon: Building2, keywords: "hubs locations" },
    ],
  },
  {
    label: "Reports & money", icon: PieChart, tabbed: true,
    entries: [
      { href: "/admin/analytics", label: "Overview", icon: BarChart3, keywords: "analytics" },
      { href: "/admin/reports", label: "Profit & loss", icon: TrendingUp, keywords: "reports" },
      { href: "/admin/profit", label: "Profit per order", icon: Percent },
      { href: "/admin/expenses", label: "Expenses", icon: Receipt },
      { href: "/admin/reports/ads", label: "Ad profit", icon: TrendingUp, keywords: "ads spend roas campaign" },
      { href: "/admin/reports/channels", label: "Sales channels", icon: Route },
      { href: "/admin/reports/traffic", label: "Traffic", icon: Activity, keywords: "visitors" },
      { href: "/admin/analytics/products", label: "Product performance", icon: PackageSearch },
      { href: "/admin/analytics/cohorts", label: "Customer groups", icon: UsersRound, keywords: "cohort" },
      { href: "/admin/export", label: "Export data", icon: Download, keywords: "csv download" },
    ],
  },
  {
    label: "Marketing", icon: Megaphone,
    entries: [
      {
        href: "/admin/coupons", label: "Offers", icon: BadgePercent,
        tabs: [
          { href: "/admin/coupons", label: "Coupons", icon: Ticket, keywords: "promo code" },
          { href: "/admin/flash-sales", label: "Flash sales", icon: Zap },
          { href: "/admin/auto-discounts", label: "Automatic discounts", icon: Tags },
          { href: "/admin/price-rules", label: "Price rules", icon: Ruler },
          { href: "/admin/bundles", label: "Bundles", icon: Layers, keywords: "kits" },
          { href: "/admin/fbt", label: "Bought together", icon: Link2 },
          { href: "/admin/order-bumps", label: "Checkout add-ons", icon: Plus, keywords: "order bumps" },
        ],
      },
      { href: "/admin/reorder-reminders", label: "Reorder reminders", icon: Repeat, keywords: "refill restock customers" },
      { href: "/admin/campaigns", label: "Email campaigns", icon: Send },
      { href: "/admin/app-alerts", label: "App notifications", icon: Megaphone, keywords: "push phone offers" },
      { href: "/admin/subscribers", label: "Email subscribers", icon: Mail },
      { href: "/admin/gift-cards", label: "Gift cards", icon: CreditCard, badge: "pendingGiftCards" },
      {
        href: "/admin/loyalty", label: "Loyalty", icon: Award,
        tabs: [
          { href: "/admin/loyalty", label: "Points", icon: Award, keywords: "bunny club" },
          { href: "/admin/store-credit", label: "Store credit", icon: Coins },
          { href: "/admin/affiliates", label: "Referrals", icon: Handshake, keywords: "affiliates" },
          { href: "/admin/memberships", label: "Membership plans", icon: Crown },
          { href: "/admin/subscriptions", label: "Repeat orders", icon: Repeat, keywords: "subscriptions" },
        ],
      },
    ],
  },
  {
    label: "Website", icon: Globe,
    entries: [
      { href: "/admin/home-builder", label: "Homepage builder", icon: Image, keywords: "home page sections drag design" },
      { href: "/admin/shop-order", label: "Shop page order", icon: ListChecks, keywords: "sort arrange products first" },
      { href: "/admin/landing-pages", label: "Landing pages", icon: FileText, keywords: "single product ads funnel" },
      { href: "/admin/banners", label: "Homepage banners", icon: Image },
      { href: "/admin/content", label: "Site text", icon: FileText, keywords: "content homepage" },
      { href: "/admin/pages", label: "Pages & policies", icon: BookOpen },
      { href: "/admin/blog", label: "Blog", icon: Newspaper, keywords: "journal" },
      { href: "/admin/categories", label: "Categories", icon: LayoutGrid },
      { href: "/admin/brands", label: "Brands", icon: Tag },
      { href: "/admin/collections", label: "Collections", icon: ListChecks },
    ],
  },
  {
    label: "Settings", icon: Settings,
    entries: [
      { href: "/admin/settings", label: "Store settings", icon: SlidersHorizontal },
      {
        href: "/admin/shipping-zones", label: "Delivery charges", icon: Map,
        tabs: [
          { href: "/admin/shipping-zones", label: "Delivery zones", icon: Map },
          { href: "/admin/delivery-rules", label: "Delivery rules", icon: CalendarClock, keywords: "weight rates dates" },
        ],
      },
      {
        href: "/admin/messages", label: "Messaging setup", icon: MessagesSquare,
        tabs: [
          { href: "/admin/messages", label: "WhatsApp & SMS", icon: MessageCircle, keywords: "templates" },
          { href: "/admin/email-studio", label: "Email Studio", icon: Mail, keywords: "templates" },
        ],
      },
      { href: "/admin/notifications", label: "Alerts", icon: Bell, keywords: "notifications" },
      { href: "/admin/checkout-fields", label: "Checkout fields", icon: SquarePen },
      { href: "/admin/workflows", label: "Automations", icon: Workflow },
      { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
      { href: "/admin/audit-log", label: "Activity log", icon: ScrollText },
    ],
  },
]

export interface NavMatch {
  group?: NavGroup
  entry: NavEntry
  page: NavPage
  score: number
}

/** The most specific page for this address: a matching query beats none, then the longest path wins. */
export function matchNav(pathname: string, search = ""): NavMatch | null {
  const params = new URLSearchParams(search)
  let best: NavMatch | null = null
  const consider = (group: NavGroup | undefined, entry: NavEntry, page: NavPage, href: string) => {
    const [path, query] = href.split("?")
    if (pathname !== path && (path === "/admin" || !pathname.startsWith(path + "/"))) return
    if (query && [...new URLSearchParams(query)].some(([k, v]) => params.get(k) !== v)) return
    const score = path.length + (query ? 1000 : 0)
    if (!best || score > best.score) best = { group, entry, page, score }
  }
  const visit = (entry: NavEntry, group?: NavGroup) => {
    for (const page of entry.tabs ?? [entry]) consider(group, entry, page, page.href)
    for (const href of entry.also ?? []) consider(group, entry, entry, href)
  }
  DAILY.forEach((e) => visit(e))
  GROUPS.forEach((g) => g.entries.forEach((e) => visit(e, g)))
  return best
}

/** Tabs to show above a page, only on the listed pages themselves (not on detail pages). */
export function tabsFor(pathname: string, search = ""): { title: string; tabs: NavPage[]; active: string } | null {
  const m = matchNav(pathname, search)
  if (!m || m.page.href.split("?")[0] !== pathname) return null
  if (m.entry.tabs) return { title: m.entry.label, tabs: m.entry.tabs, active: m.page.href }
  if (m.group?.tabbed) return { title: m.group.label, tabs: m.group.entries, active: m.page.href }
  return null
}

export function crumbsFor(pathname: string, search = ""): { label: string; href?: string }[] {
  const m = matchNav(pathname, search)
  if (!m) return [{ label: "Home", href: "/admin" }]
  const out: { label: string; href?: string }[] = []
  if (m.group) out.push({ label: m.group.label })
  out.push({ label: m.entry.label, href: m.entry.href })
  if (m.entry.tabs && m.page.href !== m.entry.href) out.push({ label: m.page.label, href: m.page.href })
  const path = m.page.href.split("?")[0]
  if (pathname !== path && pathname.startsWith(path + "/")) {
    const last = pathname.split("/").pop()
    out.push({ label: last === "new" ? "New" : last === "receipt" ? "Receipt" : "Details" })
  }
  return out
}

/** Every page once, with the section it sits in, for Ctrl+K. */
export function allPages(): (NavPage & { section: string })[] {
  return [
    ...DAILY.flatMap((e) => (e.tabs ?? [e]).map((p) => ({ ...p, section: e.tabs ? e.label : "Daily" }))),
    ...GROUPS.flatMap((g) => g.entries.flatMap((e) => (e.tabs ?? [e]).map((p) => ({ ...p, section: e.tabs ? `${g.label} · ${e.label}` : g.label })))),
  ]
}
