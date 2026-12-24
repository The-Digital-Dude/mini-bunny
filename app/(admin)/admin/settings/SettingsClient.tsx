"use client"

import { confirmDialog } from "@/components/admin/ui/ConfirmDialog"
import { apiAction } from "@/components/admin/ui/apiAction"
import { cartReminderSettings } from "@/lib/cartReminder"
import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"
import {
  Store, CreditCard, Truck, Percent, Mail, BarChart2, Users, ChevronRight,
  Monitor, Smartphone, Eye, Send, Sparkles, CheckCircle2, RefreshCw, Layers, Zap, ExternalLink } from "lucide-react"
import BannersClient from "@/app/(admin)/admin/banners/BannersClient"
import { DEFAULT_HERO_SLIDES, HERO_SLIDES_KEY, parseHeroSlides } from "@/lib/heroSlides"
import IntegrationsPanel from "@/components/admin/IntegrationsPanel"
import { Sections, FormSection, SaveBar, type SectionItem } from "@/components/admin/ui/Sections"
import { controlClass } from "@/components/admin/ui/Field"
import type { IntegrationGroup } from "@/lib/integrationFields"

type Staff = { id: string; name: string; email: string; role: string }

const TABS = [
  { id: "general", label: "General", icon: Store },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "shipping", label: "Delivery & Tax", icon: Truck },
  { id: "email", label: "Email, SMS & WhatsApp", icon: Mail },
  { id: "tracking", label: "Marketing & SEO", icon: BarChart2 },
  { id: "staff", label: "Staff", icon: Users },
]

export function SettingsClient({
  initialSettings,
  initialStaff,
  integrations,
}: {
  initialSettings: Record<string, string>
  initialStaff: Staff[]
  integrations: React.ComponentProps<typeof IntegrationsPanel>["initial"]
}) {
  const router = useRouter()
  // the open tab lives in the address (?tab=&section=), so it survives refresh and can be linked
  const tabParam = useSearchParams().get("tab")
  const activeTab = TABS.some((t) => t.id === tabParam) ? tabParam! : "general"

  // General
  const [storeName, setStoreName] = useState(initialSettings["store_name"] || "")
  const [storeTagline, setStoreTagline] = useState(initialSettings["store_tagline"] || "")
  const [storeDescription, setStoreDescription] = useState(initialSettings["store_description"] || "")
  const [supportEmail, setSupportEmail] = useState(initialSettings["support_email"] || "")
  const [supportPhone, setSupportPhone] = useState(initialSettings["support_phone"] || "")
  const [socialFacebook, setSocialFacebook] = useState(initialSettings["social_facebook"] || "")
  const [socialInstagram, setSocialInstagram] = useState(initialSettings["social_instagram"] || "")
  const [socialTiktok, setSocialTiktok] = useState(initialSettings["social_tiktok"] || "")
  const [isSaving, setIsSaving] = useState(false)

  // Payments
  const [enabledCOD, setEnabledCOD] = useState(
    !initialSettings["enabled_payment_methods"] || initialSettings["enabled_payment_methods"].includes("COD")
  )
  const [enabledBkash, setEnabledBkash] = useState(
    !initialSettings["enabled_payment_methods"] || initialSettings["enabled_payment_methods"].includes("BKASH")
  )
  const [enabledNagad, setEnabledNagad] = useState(
    !initialSettings["enabled_payment_methods"] || initialSettings["enabled_payment_methods"].includes("NAGAD")
  )
  const [bkashNumber, setBkashNumber] = useState(initialSettings["bkash_merchant_number"] || "")
  const [nagadNumber, setNagadNumber] = useState(initialSettings["nagad_merchant_number"] || "")
  const [codDepositEnabled, setCodDepositEnabled] = useState(initialSettings["cod_deposit_enabled"] === "true")
  const [codDepositAmount, setCodDepositAmount] = useState(initialSettings["cod_deposit_amount"] || "100")
  const [isPaymentSaving, setIsPaymentSaving] = useState(false)

  // Shipping & Tax
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(initialSettings["free_shipping_above"] || "")
  const [shippingChargeAmount, setShippingChargeAmount] = useState(initialSettings["shipping_charge"] || "60")
  const [taxEnabled, setTaxEnabled] = useState(initialSettings["tax_enabled"] === "true")
  const [taxRate, setTaxRate] = useState(initialSettings["tax_rate"] || "")
  const [taxLabel, setTaxLabel] = useState(initialSettings["tax_label"] || "VAT")
  const [isShippingTaxSaving, setIsShippingTaxSaving] = useState(false)

  // SMTP
  const [smtpHost, setSmtpHost] = useState(initialSettings["smtp_host"] || "")
  const [smtpPort, setSmtpPort] = useState(initialSettings["smtp_port"] || "587")
  const [smtpSecure, setSmtpSecure] = useState(initialSettings["smtp_secure"] === "true")
  const [smtpUser, setSmtpUser] = useState(initialSettings["smtp_user"] || "")
  const [smtpPass, setSmtpPass] = useState(initialSettings["smtp_pass"] || "")
  const [smtpFromName, setSmtpFromName] = useState(initialSettings["smtp_from_name"] || "")
  const [smtpFromEmail, setSmtpFromEmail] = useState(initialSettings["smtp_from_email"] || "")
  const [adminNotificationEmail, setAdminNotificationEmail] = useState(initialSettings["admin_notification_email"] || "")
  const [testEmailTo, setTestEmailTo] = useState("")
  const [isSmtpSaving, setIsSmtpSaving] = useState(false)
  const [isSendingTest, setIsSendingTest] = useState(false)
  const [reminderText, setReminderText] = useState(() =>
    cartReminderSettings(Object.entries(initialSettings).map(([key, value]) => ({ key, value: String(value) }))))
  const [abandonedCartEmailEnabled, setAbandonedCartEmailEnabled] = useState(initialSettings["abandoned_cart_email_enabled"] === "true")
  const [abandonedCartSmsEnabled, setAbandonedCartSmsEnabled] = useState(initialSettings["abandoned_cart_sms_enabled"] === "true")
  const [abandonedCartCouponCode, setAbandonedCartCouponCode] = useState(initialSettings["abandoned_cart_coupon_code"] || "COMEBACK10")
  const [abandonedCartDiscountType, setAbandonedCartDiscountType] = useState(initialSettings["abandoned_cart_discount_type"] || "PERCENTAGE")
  const [abandonedCartDiscountValue, setAbandonedCartDiscountValue] = useState(initialSettings["abandoned_cart_discount_value"] || "10")
  const [abandonedCartMinOrder, setAbandonedCartMinOrder] = useState(initialSettings["abandoned_cart_min_order"] || "1000")
  const [isAbandonedCartSaving, setIsAbandonedCartSaving] = useState(false)

  // Email Studio State
  const [selectedTemplateKey, setSelectedTemplateKey] = useState("order_confirmation")
  const [previewHtml, setPreviewHtml] = useState("")
  const [previewSubject, setPreviewSubject] = useState("")
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop")
  const [templateTestEmail, setTemplateTestEmail] = useState("minibunnyforu@gmail.com")
  const [isSendingTemplateTest, setIsSendingTemplateTest] = useState(false)

  const loadTemplatePreview = async (key: string) => {
    setIsLoadingPreview(true)
    try {
      const res = await fetch(`/api/admin/settings/email-preview?key=${key}`)
      const data = await res.json()
      if (res.ok) {
        setPreviewHtml(data.html || "")
        setPreviewSubject(data.subject || "")
      } else {
        toast.error(data.error || "Failed to load template preview")
      }
    } catch {
      toast.error("Network error loading preview")
    } finally {
      setIsLoadingPreview(false)
    }
  }

  useEffect(() => {
    if (activeTab === "email" && !previewHtml) {
      loadTemplatePreview(selectedTemplateKey)
    }
  }, [activeTab])

  const handleSelectTemplate = (key: string) => {
    setSelectedTemplateKey(key)
    loadTemplatePreview(key)
  }

  const handleSendTemplateTest = async () => {
    if (!templateTestEmail) {
      toast.error("Enter a recipient email address")
      return
    }
    setIsSendingTemplateTest(true)
    try {
      const res = await fetch("/api/admin/settings/email-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateKey: selectedTemplateKey,
          recipientEmail: templateTestEmail,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(`Test email sent to ${templateTestEmail}! Check your inbox.`)
      } else {
        toast.error(data.error || "Failed to send test email")
      }
    } catch {
      toast.error("Failed to send test email")
    } finally {
      setIsSendingTemplateTest(false)
    }
  }

  // Tracking
  const [ga4Id, setGa4Id] = useState(initialSettings["ga4_id"] || "")
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://minibunnybd.com").replace(/\/$/, "")
  const [googleVerification, setGoogleVerification] = useState(initialSettings["google_site_verification"] || "")
  const [gtmId, setGtmId] = useState(initialSettings["gtm_id"] || "")
  const [metaPixelId, setMetaPixelId] = useState(initialSettings["meta_pixel_id"] || "")
  const [clarityId, setClarityId] = useState(initialSettings["clarity_id"] || "")
  const [metaTitle, setMetaTitle] = useState(initialSettings["meta_title"] || "")
  const [metaDescription, setMetaDescription] = useState(initialSettings["meta_description"] || "")
  const [isTrackingSaving, setIsTrackingSaving] = useState(false)

  // Staff
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("STAFF")
  const [isInviteOpen, setIsInviteOpen] = useState(false)

  const patch = async (settings: Record<string, any>) => {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    })
    return res.ok
  }

  const handleSaveGeneral = async () => {
    setIsSaving(true)
    try {
      const ok = await patch({
        store_name: storeName, store_tagline: storeTagline, store_description: storeDescription,
        support_email: supportEmail, support_phone: supportPhone,
        social_facebook: socialFacebook, social_instagram: socialInstagram, social_tiktok: socialTiktok,
      })
      ok ? toast.success("General settings saved") : toast.error("Failed to save")
      if (ok) router.refresh()
    } catch { toast.error("Error saving") } finally { setIsSaving(false) }
  }

  const handleSavePayments = async () => {
    setIsPaymentSaving(true)
    try {
      const ok = await patch({
        enabled_payment_methods: [enabledCOD && "COD", enabledBkash && "BKASH", enabledNagad && "NAGAD"].filter(Boolean).join(","),
        bkash_merchant_number: bkashNumber,
        nagad_merchant_number: nagadNumber,
        cod_deposit_enabled: codDepositEnabled,
        cod_deposit_amount: codDepositAmount,
      })
      ok ? toast.success("Payment settings saved") : toast.error("Failed to save")
      if (ok) router.refresh()
    } catch { toast.error("Error saving") } finally { setIsPaymentSaving(false) }
  }

  const handleSaveShippingTax = async () => {
    setIsShippingTaxSaving(true)
    try {
      const ok = await patch({
        free_shipping_above: freeShippingThreshold,
        shipping_charge: shippingChargeAmount,
        tax_enabled: taxEnabled,
        tax_rate: taxRate,
        tax_label: taxLabel,
      })
      ok ? toast.success("Shipping & tax settings saved") : toast.error("Failed to save")
      if (ok) router.refresh()
    } catch { toast.error("Error saving") } finally { setIsShippingTaxSaving(false) }
  }

  const handleSaveSmtp = async () => {
    setIsSmtpSaving(true)
    try {
      const ok = await patch({
        smtp_host: smtpHost, smtp_port: smtpPort, smtp_secure: smtpSecure,
        smtp_user: smtpUser, smtp_pass: smtpPass,
        smtp_from_name: smtpFromName, smtp_from_email: smtpFromEmail,
        admin_notification_email: adminNotificationEmail,
      })
      ok ? toast.success("SMTP settings saved") : toast.error("Failed to save")
    } catch { toast.error("Error saving") } finally { setIsSmtpSaving(false) }
  }

  const handleSendTestEmail = async () => {
    if (!testEmailTo) { toast.error("Enter a recipient email"); return }
    setIsSendingTest(true)
    try {
      const res = await fetch("/api/admin/settings/test-email", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: testEmailTo }),
      })
      const d = await res.json()
      res.ok ? toast.success("Test email sent! Check your inbox.") : toast.error(d.error || "Failed to send")
    } catch { toast.error("Error sending") } finally { setIsSendingTest(false) }
  }

  const handleSaveAbandonedCart = async () => {
    setIsAbandonedCartSaving(true)
    try {
      const ok = await patch({
        ...reminderText,
        abandoned_cart_email_enabled: abandonedCartEmailEnabled,
        abandoned_cart_sms_enabled: abandonedCartSmsEnabled,
        abandoned_cart_coupon_code: abandonedCartCouponCode,
        abandoned_cart_discount_type: abandonedCartDiscountType,
        abandoned_cart_discount_value: abandonedCartDiscountValue,
        abandoned_cart_min_order: abandonedCartMinOrder,
      })
      ok ? toast.success("Abandoned cart settings & recovery coupon saved") : toast.error("Failed to save")
    } catch { toast.error("Error saving") } finally { setIsAbandonedCartSaving(false) }
  }

  const handleSaveTracking = async () => {
    setIsTrackingSaving(true)
    try {
      const ok = await patch({ google_site_verification: googleVerification, gtm_id: gtmId, ga4_id: ga4Id, meta_pixel_id: metaPixelId, clarity_id: clarityId, meta_title: metaTitle, meta_description: metaDescription })
      ok ? toast.success("Tracking & SEO saved") : toast.error("Failed to save")
      if (ok) router.refresh()
    } catch { toast.error("Error saving") } finally { setIsTrackingSaving(false) }
  }

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch("/api/admin/settings/staff", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      })
      if (res.ok) { toast.success("Staff member added"); setIsInviteOpen(false); setInviteEmail(""); router.refresh() }
      else { const d = await res.json(); toast.error(d.error || "Failed") }
    } catch { toast.error("Error") }
  }

  const handleRoleChange = async (id: string, newRole: string) => {
    const person = initialStaff.find((s) => s.id === id)
    if (!person || !newRole || newRole === person.role) return
    const ok = await confirmDialog(newRole === "ADMIN"
      ? { title: `Make ${person.name} an admin?`, description: "Admins can see and change everything, including money and settings.", confirmLabel: "Make admin", tone: "danger" }
      : { title: `Change ${person.name} to staff?`, description: "They will only be able to work on orders.", confirmLabel: "Change role" })
    if (!ok) return
    const res = await apiAction(`/api/admin/settings/staff/${id}`, { method: "PATCH", body: { role: newRole }, success: "Role updated", error: "Could not change the role" })
    if (res.ok) router.refresh()
  }

  const handleRemoveStaff = async (id: string, name: string) => {
    if (!(await confirmDialog({ title: `Remove ${name}?`, description: "They will become a regular customer.", confirmLabel: "Remove", tone: "danger" }))) return
    const res = await apiAction(`/api/admin/settings/staff/${id}`, { method: "DELETE", success: "Staff member removed", error: "Could not remove" })
    if (res.ok) router.refresh()
  }

  const generalBar = <SaveBar onSave={handleSaveGeneral} saving={isSaving} label="Save General Settings" />
  const paymentBar = <SaveBar onSave={handleSavePayments} saving={isPaymentSaving} label="Save Payment Settings" />
  const shippingBar = <SaveBar onSave={handleSaveShippingTax} saving={isShippingTaxSaving} label="Save Shipping & Tax" />
  const cartBar = <SaveBar onSave={handleSaveAbandonedCart} saving={isAbandonedCartSaving} label="Save Automation & Coupon Settings" />
  const trackingBar = <SaveBar onSave={handleSaveTracking} saving={isTrackingSaving} label="Save Marketing & SEO" />
  // each service is its own section, and saves only its own keys
  const service = (id: IntegrationGroup, label: string) => ({ id, label, content: <IntegrationsPanel groups={[id]} initial={integrations} /> })

  const tabSections: Record<string, SectionItem[]> = {
    general: [
      { id: "identity", label: "Store identity", content: <>
        <FormSection title="Store identity">
          <Field label="Store Name"><Input value={storeName} onChange={(e) => setStoreName(e.target.value)} /></Field>
          <Field label="Tagline"><Input value={storeTagline} onChange={(e) => setStoreTagline(e.target.value)} placeholder="Wear Your Story" /></Field>
          <Field label="Description" wide>
            <textarea value={storeDescription} onChange={(e) => setStoreDescription(e.target.value)} rows={3} className={`${controlClass} resize-none`} />
          </Field>
          <Field label="Currency"><Input value="BDT (৳)" disabled className="bg-muted text-muted-foreground" /></Field>
        </FormSection>
        {generalBar}
      </> },
      { id: "contact", label: "Contact", content: <>
        <FormSection title="Contact">
          <Field label="Support Email"><Input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} placeholder="support@store.com" /></Field>
          <Field label="Support Phone"><Input value={supportPhone} onChange={(e) => setSupportPhone(e.target.value)} placeholder="+880 1XXXXXXXXX" /></Field>
        </FormSection>
        {generalBar}
      </> },
      { id: "social", label: "Social links", content: <>
        <FormSection title="Social links">
          <Field label="Facebook"><Input value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} placeholder="https://facebook.com/..." /></Field>
          <Field label="Instagram"><Input value={socialInstagram} onChange={(e) => setSocialInstagram(e.target.value)} placeholder="https://instagram.com/..." /></Field>
          <Field label="TikTok"><Input value={socialTiktok} onChange={(e) => setSocialTiktok(e.target.value)} placeholder="https://tiktok.com/..." /></Field>
        </FormSection>
        {generalBar}
      </> },
      { id: "banners", label: "Homepage banners", content: <BannersClient initial={initialSettings[HERO_SLIDES_KEY] ? parseHeroSlides(initialSettings[HERO_SLIDES_KEY]) : DEFAULT_HERO_SLIDES} /> },
    ],
    payments: [
      { id: "methods", label: "Payment methods", content: <>
        <FormSection title="Payment methods" description="Which methods appear at checkout.">
          <div className="sm:col-span-2 divide-y divide-border">
            <ToggleRow label="Cash on Delivery (COD)" description="Customer pays on delivery" checked={enabledCOD} onChange={setEnabledCOD} />
            <ToggleRow label="bKash" description="Mobile banking" checked={enabledBkash} onChange={setEnabledBkash} />
            <ToggleRow label="Nagad" description="Mobile banking" checked={enabledNagad} onChange={setEnabledNagad} />
          </div>
          {enabledBkash && (
            <Field label="bKash Merchant Number"><Input value={bkashNumber} onChange={(e) => setBkashNumber(e.target.value)} placeholder="01XXXXXXXXX" /></Field>
          )}
          {enabledNagad && (
            <Field label="Nagad Merchant Number"><Input value={nagadNumber} onChange={(e) => setNagadNumber(e.target.value)} placeholder="01XXXXXXXXX" /></Field>
          )}
        </FormSection>
        {paymentBar}
      </> },
      { id: "deposit", label: "COD deposit", content: <>
        <FormSection title="COD advance deposit" description="A small bKash deposit before confirming COD orders reduces fake orders and returns.">
          <div className="sm:col-span-2">
            <ToggleRow label="Require deposit on all COD orders" description="When off, only flagged high-risk customers are asked" checked={codDepositEnabled} onChange={setCodDepositEnabled} />
          </div>
          <Field label="Deposit Amount (৳)" hint="Recommended ৳100–200">
            <Input type="number" min="0" value={codDepositAmount} onChange={(e) => setCodDepositAmount(e.target.value)} placeholder="100" />
          </Field>
        </FormSection>
        {paymentBar}
      </> },
      service("sslcommerz", "SSLCommerz"),
      service("uddoktapay", "UddoktaPay"),
    ],
    shipping: [
      { id: "rates", label: "Delivery charge", content: <>
        <FormSection title="Delivery charge" description="Flat rate for every order.">
          <Field label="Flat Shipping Charge (৳)"><Input type="number" min="0" value={shippingChargeAmount} onChange={(e) => setShippingChargeAmount(e.target.value)} /></Field>
          <Field label="Free Shipping Above (৳)"><Input type="number" min="0" value={freeShippingThreshold} onChange={(e) => setFreeShippingThreshold(e.target.value)} placeholder="Leave blank to disable" /></Field>
          <p className="text-xs text-muted-foreground sm:col-span-2">For zone-based rates, use <a href="/admin/shipping-zones" className="underline">Shipping Zones</a>.</p>
        </FormSection>
        {shippingBar}
      </> },
      { id: "tax", label: "VAT / Tax", content: <>
        <FormSection title="VAT / Tax">
          <div className="sm:col-span-2">
            <ToggleRow label="Enable tax at checkout" description="Calculated on subtotal, shown as a separate line" checked={taxEnabled} onChange={setTaxEnabled} />
          </div>
          {taxEnabled && (<>
            <Field label="Tax Rate (%)"><Input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} placeholder="e.g. 5" /></Field>
            <Field label="Tax Label"><Input value={taxLabel} onChange={(e) => setTaxLabel(e.target.value)} placeholder="VAT" /></Field>
          </>)}
        </FormSection>
        {shippingBar}
      </> },
      service("steadfast", "Steadfast"),
      service("carrybee", "Carrybee"),
      service("pathao", "Pathao"),
      service("fraud", "Fraud checker"),
    ],
    email: [
      { id: "previews", label: "Email previews", content: <>
            {/* Interactive Email Template Studio Card */}
            <Card className="border-border shadow-sm overflow-hidden">
              <CardHeader className="bg-muted/60 border-b border-border pb-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <span>Email previews</span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      See each email your customers get and send yourself a test.
                    </CardDescription>
                  </div>

                  {/* Template Dropdown */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      aria-label="Email template"
                      value={selectedTemplateKey}
                      onChange={(e) => handleSelectTemplate(e.target.value)}
                      className="h-9 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all min-w-0 sm:min-w-[240px]"
                    >
                      <optgroup label="🛍️ Customer Orders">
                        <option value="order_confirmation">1. Order Confirmed (Itemized + COD)</option>
                        <option value="shipping_dispatched">2. Shipment Dispatched (Tracking Badge)</option>
                        <option value="order_delivered">3. Delivery Confirmed (Care Notice)</option>
                        <option value="order_status_update">4. Order Status Update</option>
                        <option value="return_update">5. Return / Refund Decision</option>
                      </optgroup>
                      <optgroup label="💌 Marketing & Retention">
                        <option value="abandoned_cart">6. Abandoned Cart Recovery</option>
                        <option value="welcome_email">7. Member Welcome & Perks</option>
                        <option value="gift_card">8. Gift Card Received (Voucher)</option>
                        <option value="store_credit">9. Store Credit Added (Wallet)</option>
                        <option value="back_in_stock">10. Back In Stock Watchlist Alert</option>
                        <option value="review_request">11. Post-Purchase Baby Outfit Review</option>
                      </optgroup>
                      <optgroup label="🔐 Security & Auth">
                        <option value="password_reset">12. Password Reset / OTP Verification</option>
                      </optgroup>
                      <optgroup label="🚨 Admin Operational Alerts">
                        <option value="admin_new_order">13. Admin: Instant New Order Alert</option>
                        <option value="admin_low_stock">14. Admin: Low Stock Inventory Warning</option>
                      </optgroup>
                    </select>

                    {/* Viewport Toggles */}
                    <div className="flex rounded-lg border border-border bg-card p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("desktop")}
                        className={cn(
                          "px-2.5 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors",
                          previewDevice === "desktop" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
                        )}
                        title="Desktop View (600px)"
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Desktop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("mobile")}
                        className={cn(
                          "px-2.5 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors",
                          previewDevice === "mobile" ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
                        )}
                        title="Mobile View (375px)"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Mobile</span>
                      </button>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadTemplatePreview(selectedTemplateKey)}
                      disabled={isLoadingPreview}
                      className="h-9 px-2.5 text-xs"
                      title="Refresh Preview"
                    >
                      <RefreshCw className={cn("w-3.5 h-3.5", isLoadingPreview && "animate-spin text-primary")} />
                    </Button>
                  </div>
                </div>

                {/* Subject Preview Bar */}
                {previewSubject && (
                  <div className="mt-3 pt-3 border-t border-border flex items-center gap-2 text-xs">
                    <span className="font-bold text-muted-foreground uppercase tracking-wider text-xs">Subject:</span>
                    <span className="font-semibold text-foreground bg-card border border-border/80 px-2.5 py-1 rounded-md shadow-2xs font-sans">
                      {previewSubject}
                    </span>
                  </div>
                )}
              </CardHeader>

              <CardContent className="p-0 bg-muted/70">
                {/* Visual Iframe Frame */}
                <div className="p-4 sm:p-6 flex justify-center items-start min-h-[520px]">
                  <div
                    className={cn(
                      "bg-card rounded-2xl shadow-xl transition-all duration-300 border border-border overflow-hidden flex flex-col",
                      previewDevice === "desktop" ? "w-full max-w-[620px]" : "w-[375px]"
                    )}
                  >
                    {/* Frame Top Bar */}
                    <div className="bg-primary text-muted-foreground px-3 py-1.5 flex items-center justify-between text-xs font-mono select-none">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-danger" />
                        <span className="w-2 h-2 rounded-full bg-warning" />
                        <span className="w-2 h-2 rounded-full bg-success" />
                        <span className="ml-2 text-muted-foreground">Mini Bunny Email Client Preview</span>
                      </div>
                      <span>{previewDevice === "desktop" ? "600px" : "375px"}</span>
                    </div>

                    {/* Rendered HTML */}
                    <iframe
                      srcDoc={previewHtml}
                      title="Email Template Preview"
                      className="w-full h-[580px] border-none bg-muted"
                      sandbox="allow-same-origin allow-scripts"
                    />
                  </div>
                </div>

                {/* 1-Click Test Sender Footer */}
                <div className="p-4 bg-card border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <span className="text-xs font-semibold text-foreground whitespace-nowrap">Send Test Email:</span>
                    <Input
                      type="email"
                      value={templateTestEmail}
                      onChange={(e) => setTemplateTestEmail(e.target.value)}
                      placeholder="recipient@example.com"
                      className="h-9 text-xs w-full sm:w-72 rounded-xl"
                    />
                  </div>
                  <Button
                    onClick={handleSendTemplateTest}
                    disabled={isSendingTemplateTest || !previewHtml}
                    className="h-9 px-4 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-xs font-bold shadow-sm w-full sm:w-auto flex items-center gap-1.5"
                  >
                    {isSendingTemplateTest ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Sending via Brevo...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Test Email ({selectedTemplateKey})</span>
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
      </> },
      { id: "recovery", label: "Cart recovery", content: <>
        <FormSection title="Cart recovery" description="Emails 1h and 24h after a cart is left, with a discount that applies itself.">
          <div className="sm:col-span-2 divide-y divide-border">
            <ToggleRow label="Send abandoned cart recovery emails" description="Emails saved carts 1 hour and 24 hours after checkout is left." checked={abandonedCartEmailEnabled} onChange={setAbandonedCartEmailEnabled} />
            <ToggleRow label="Send an SMS reminder 2 hours after abandonment" description="Sent once per cart to shoppers who left a phone number. Needs SMS set up." checked={abandonedCartSmsEnabled} onChange={setAbandonedCartSmsEnabled} />
          </div>
                {abandonedCartEmailEnabled && (
                  <div className="space-y-4 sm:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">24-Hour Incentive Coupon Configuration</p>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <Field label="Recovery Coupon Code" hint="E.g. COMEBACK10">
                          <Input
                            value={abandonedCartCouponCode}
                            onChange={(e) => setAbandonedCartCouponCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                            placeholder="COMEBACK10"
                            className="font-mono uppercase font-bold"
                          />
                        </Field>
                      </div>
                      <div>
                        <Field label="Discount Type">
                          <select
                            value={abandonedCartDiscountType}
                            onChange={(e) => setAbandonedCartDiscountType(e.target.value)}
                            className="w-full h-10 px-3 rounded-md border border-border bg-card text-sm font-medium focus:outline-none focus:ring-2 focus:ring-border"
                          >
                            <option value="PERCENTAGE">Percentage (%)</option>
                            <option value="FLAT">Flat Amount (৳)</option>
                          </select>
                        </Field>
                      </div>
                      <div>
                        <Field label="Discount Value" hint={abandonedCartDiscountType === "PERCENTAGE" ? "E.g. 10 for 10%" : "E.g. 150 for ৳150"}>
                          <Input
                            type="number"
                            value={abandonedCartDiscountValue}
                            onChange={(e) => setAbandonedCartDiscountValue(e.target.value)}
                            placeholder={abandonedCartDiscountType === "PERCENTAGE" ? "10" : "150"}
                          />
                        </Field>
                      </div>
                      <div>
                        <Field label="Min Order Amount (৳)" hint="Optional order threshold">
                          <Input
                            type="number"
                            value={abandonedCartMinOrder}
                            onChange={(e) => setAbandonedCartMinOrder(e.target.value)}
                            placeholder="1000"
                          />
                        </Field>
                      </div>
                    </div>
                  </div>
                )}
        </FormSection>
        {cartBar}
      </> },
      { id: "messages", label: "Timing & messages", content: <>
        <FormSection title="Timing and messages">
          <div className="space-y-3 sm:col-span-2">
                  <p className="text-xs text-muted-foreground">You can write {"{name} {items} {total} {link}"} in any message, and {"{coupon} {discount}"} in the second email. A blank box goes back to the standard wording.</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {([
                      ["abandoned_email1_hours", "First email after (hours)"],
                      ["abandoned_email2_hours", "Second email after (hours)"],
                      ["abandoned_email1_subject", "First email subject"],
                      ["abandoned_email2_subject", "Second email subject"],
                      ["abandoned_email1_note", "First email note"],
                      ["abandoned_email2_note", "Second email note"],
                      ["abandoned_sms_hours", "SMS after (hours)"],
                      ["abandoned_sms_message", "SMS message"],
                      ["abandoned_whatsapp_message", "WhatsApp message (sent by hand from Abandoned Carts)"],
                    ] as const).map(([key, label]) => (
                      <Field key={key} label={label}>
                        <Input
                          type={key.endsWith("_hours") ? "number" : "text"}
                          min={key.endsWith("_hours") ? 1 : undefined}
                          value={reminderText[key]}
                          onChange={(e) => setReminderText((t) => ({ ...t, [key]: e.target.value }))}
                        />
                      </Field>
                    ))}
                  </div>
          </div>
        </FormSection>
        {cartBar}
      </> },
      { id: "smtp", label: "SMTP server", content: <>
        <FormSection title="Custom SMTP server" description="Optional. Emails go through Brevo unless you fill this in.">
          <Field label="SMTP Host"><Input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="smtp.gmail.com" /></Field>
          <Field label="Port"><Input type="number" value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} placeholder="587" /></Field>
          <div className="sm:col-span-2">
            <ToggleRow label="Use SSL/TLS (port 465)" description="Disable to use STARTTLS on port 587" checked={smtpSecure} onChange={setSmtpSecure} />
          </div>
          <Field label="SMTP Username"><Input value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} placeholder="noreply@store.com" /></Field>
          <Field label="SMTP Password"><Input type="password" autoComplete="new-password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder="App password" /></Field>
          <Field label="From Name"><Input value={smtpFromName} onChange={(e) => setSmtpFromName(e.target.value)} placeholder="Mini Bunny" /></Field>
          <Field label="From Email"><Input type="email" value={smtpFromEmail} onChange={(e) => setSmtpFromEmail(e.target.value)} placeholder="minibunnyforu@gmail.com" /></Field>
          <Field label="Admin Notification Email" hint="Gets an alert for every new order" wide>
            <Input type="email" value={adminNotificationEmail} onChange={(e) => setAdminNotificationEmail(e.target.value)} placeholder="minibunnyforu@gmail.com" />
          </Field>
        </FormSection>
        <SaveBar onSave={handleSaveSmtp} saving={isSmtpSaving} label="Save Custom SMTP Settings" />
      </> },
      service("sms", "SMS"),
      service("whatsapp", "WhatsApp"),
    ],
    tracking: [
      { id: "analytics", label: "Analytics", content: <>
        <FormSection title="Analytics">
          <Field label="Google site verification code" hint="Meta tag content; separate several with a comma"><Input value={googleVerification} onChange={(e) => setGoogleVerification(e.target.value)} /></Field>
          <Field label="Google Tag Manager" hint="GTM-XXXXXXX; separate two with a comma"><Input value={gtmId} onChange={(e) => setGtmId(e.target.value)} placeholder="GTM-XXXXXXX" /></Field>
          <Field label="Google Analytics 4 (GA4)" hint="e.g. G-XXXXXXXXXX"><Input value={ga4Id} onChange={(e) => setGa4Id(e.target.value)} placeholder="G-XXXXXXXXXX" /></Field>
          <Field label="Meta Pixel ID" hint="e.g. 123456789012345"><Input value={metaPixelId} onChange={(e) => setMetaPixelId(e.target.value)} placeholder="123456789012345" /></Field>
          <Field label="Microsoft Clarity ID" hint="e.g. abc123xyz"><Input value={clarityId} onChange={(e) => setClarityId(e.target.value)} placeholder="abc123xyz" /></Field>
        </FormSection>
        {trackingBar}
      </> },
      { id: "seo", label: "Default SEO", content: <>
        <FormSection title="Default SEO">
          <Field label="Site Title" wide><Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Mini Bunny | Made with Love for Little Ones" /></Field>
          <Field label="Meta Description" hint={`${metaDescription.length}/160 characters`} wide>
            <textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} rows={3} className={`${controlClass} resize-none`} />
          </Field>
        </FormSection>
        {trackingBar}
      </> },
      { id: "feeds", label: "Feed & sitemap", content:
        <FormSection title="Catalogues and Search Console">
          <div className="space-y-4 sm:col-span-2">
                {[
                  { label: "Product feed", path: "/api/feed", hint: "Paste into Google Merchant Center and Meta Commerce Manager as a scheduled feed. It follows your products, prices and stock." },
                  { label: "Sitemap", path: "/sitemap.xml", hint: "Submit once in Google Search Console. New and hidden products are picked up automatically." },
                ].map((link) => (
                  <Field key={link.path} label={link.label} hint={link.hint}>
                    <div className="flex gap-2">
                      <Input readOnly value={siteUrl + link.path} onFocus={(e) => e.target.select()} />
                      <Button type="button" variant="outline" onClick={() => navigator.clipboard.writeText(siteUrl + link.path).then(() => toast.success("Link copied"))}>Copy</Button>
                    </div>
                  </Field>
                ))}
          </div>
        </FormSection> },
      service("meta", "Meta server-side"),
    ],
  }

  const staffPanel = (
    <>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">Staff</h2>
                <p className="text-sm text-muted-foreground">Manage administrators and staff access.</p>
              </div>
              <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
                <DialogTrigger render={<Button size="sm">Add Staff</Button>} />
                <DialogContent>
                  <DialogHeader><DialogTitle>Add a Staff Member</DialogTitle></DialogHeader>
                  <form onSubmit={handleInvite} className="space-y-4 mt-4">
                    <Field label="Email Address">
                      <Input required type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="staff@example.com" />
                    </Field>
                    <Field label="Role">
                      <Select value={inviteRole} onValueChange={(val) => setInviteRole(val || "STAFF")}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="STAFF">Staff (orders only, at /staff)</SelectItem>
                          <SelectItem value="ADMIN">Administrator (Full Access)</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Button type="submit" className="w-full">Add Staff Member</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
            <Card>
              <CardContent className="p-0">
                <Table className="admin-table-cards">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {initialStaff.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="h-16 text-center text-muted-foreground">No staff members yet.</TableCell>
                      </TableRow>
                    ) : (
                      initialStaff.map((staff) => (
                        <TableRow key={staff.id}>
                          <TableCell className="font-medium">{staff.name}</TableCell>
                          <TableCell data-label="Email" className="text-muted-foreground">{staff.email}</TableCell>
                          <TableCell data-label="Role">
                            <Select value={staff.role} onValueChange={(val) => handleRoleChange(staff.id, val || "")}>
                              <SelectTrigger aria-label={`Role of ${staff.name}`} className="w-[110px] h-10 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="STAFF">Staff</SelectItem>
                                <SelectItem value="ADMIN">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="destructive" size="sm" onClick={() => handleRemoveStaff(staff.id, staff.name)}>Remove</Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
    </>
  )

  return (
    <Sections
      param="tab"
      layout="tabs"
      label="Settings"
      className="max-w-4xl"
      sections={TABS.map((t) => ({
        ...t,
        content: t.id === "staff" ? staffPanel : <Sections sections={tabSections[t.id]} label={`${t.label} sections`} />,
      }))}
    />
  )
}

// wrapping the control in the label links the two without ids
function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={cn("block space-y-1.5", wide && "sm:col-span-2")}>
      <span className="block text-sm font-semibold">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  )
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
