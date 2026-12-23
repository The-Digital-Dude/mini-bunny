"use client"

import { cartReminderSettings } from "@/lib/cartReminder"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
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
import IntegrationsPanel from "@/components/admin/IntegrationsPanel"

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
}: {
  initialSettings: Record<string, string>
  initialStaff: Staff[]
}) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("general")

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
    try {
      const res = await fetch(`/api/admin/settings/staff/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      })
      res.ok ? toast.success("Role updated") : toast.error("Failed")
      if (res.ok) router.refresh()
    } catch { toast.error("Error") }
  }

  const handleRemoveStaff = async (id: string, name: string) => {
    if (!confirm(`Remove ${name}? They will become a regular customer.`)) return
    try {
      const res = await fetch(`/api/admin/settings/staff/${id}`, { method: "DELETE" })
      res.ok ? toast.success("Removed") : toast.error("Failed")
      if (res.ok) router.refresh()
    } catch { toast.error("Error") }
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
      {/* Tab sidebar */}
      <aside className="lg:w-52 shrink-0">
        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
          {TABS.map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-all text-left w-full",
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </aside>

      {/* Tab content */}
      <div className="flex-1 min-w-0 max-w-2xl">

        {/* General */}
        {activeTab === "general" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">General</h2>
              <p className="text-sm text-muted-foreground">Your store's name, contact details, and social links.</p>
            </div>
            <Card>
              <CardHeader><CardTitle className="text-base">Store Identity</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Field label="Store Name"><Input value={storeName} onChange={(e) => setStoreName(e.target.value)} /></Field>
                <Field label="Tagline"><Input value={storeTagline} onChange={(e) => setStoreTagline(e.target.value)} placeholder="Wear Your Story" /></Field>
                <Field label="Description">
                  <textarea value={storeDescription} onChange={(e) => setStoreDescription(e.target.value)} rows={3}
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
                </Field>
                <Field label="Currency"><Input value="BDT (৳)" disabled className="bg-muted text-muted-foreground" /></Field>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Contact</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Support Email"><Input type="email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} placeholder="support@store.com" /></Field>
                  <Field label="Support Phone"><Input value={supportPhone} onChange={(e) => setSupportPhone(e.target.value)} placeholder="+880 1XXXXXXXXX" /></Field>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Social Links</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Field label="Facebook"><Input value={socialFacebook} onChange={(e) => setSocialFacebook(e.target.value)} placeholder="https://facebook.com/..." /></Field>
                <Field label="Instagram"><Input value={socialInstagram} onChange={(e) => setSocialInstagram(e.target.value)} placeholder="https://instagram.com/..." /></Field>
                <Field label="TikTok"><Input value={socialTiktok} onChange={(e) => setSocialTiktok(e.target.value)} placeholder="https://tiktok.com/..." /></Field>
              </CardContent>
            </Card>
            <Button onClick={handleSaveGeneral} disabled={isSaving}>{isSaving ? "Saving…" : "Save General Settings"}</Button>
          </div>
        )}

        {/* Payments */}
        {activeTab === "payments" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Payments</h2>
              <p className="text-sm text-muted-foreground">Control which payment methods appear at checkout.</p>
            </div>
            <Card>
              <CardHeader><CardTitle className="text-base">Payment Methods</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <ToggleRow
                  label="Cash on Delivery (COD)"
                  description="Customer pays on delivery"
                  checked={enabledCOD} onChange={setEnabledCOD}
                />
                <ToggleRow
                  label="bKash"
                  description="Mobile banking"
                  checked={enabledBkash} onChange={setEnabledBkash}
                />
                {enabledBkash && (
                  <Field label="bKash Merchant Number" indent>
                    <Input value={bkashNumber} onChange={(e) => setBkashNumber(e.target.value)} placeholder="01XXXXXXXXX" />
                  </Field>
                )}
                <ToggleRow
                  label="Nagad"
                  description="Mobile banking"
                  checked={enabledNagad} onChange={setEnabledNagad}
                />
                {enabledNagad && (
                  <Field label="Nagad Merchant Number" indent>
                    <Input value={nagadNumber} onChange={(e) => setNagadNumber(e.target.value)} placeholder="01XXXXXXXXX" />
                  </Field>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">COD Advance Deposit</CardTitle>
                <CardDescription>Require a small bKash deposit before confirming COD orders — reduces fake orders and RTO.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ToggleRow
                  label="Require deposit on all COD orders"
                  description="When off, only flagged high-risk customers are asked"
                  checked={codDepositEnabled} onChange={setCodDepositEnabled}
                />
                <Field label="Deposit Amount (৳)">
                  <Input type="number" min="0" value={codDepositAmount} onChange={(e) => setCodDepositAmount(e.target.value)} placeholder="100" />
                  <p className="text-xs text-muted-foreground mt-1">Recommended ৳100–200. Remainder collected on delivery.</p>
                </Field>
              </CardContent>
            </Card>
            <Button onClick={handleSavePayments} disabled={isPaymentSaving}>{isPaymentSaving ? "Saving…" : "Save Payment Settings"}</Button>
            <div className="space-y-3 border-t pt-6">
              <h3 className="text-base font-semibold">Online payment gateways</h3>
              <IntegrationsPanel groups={["sslcommerz", "uddoktapay"]} />
            </div>
          </div>
        )}

        {/* Shipping & Tax */}
        {activeTab === "shipping" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Shipping & Tax</h2>
              <p className="text-sm text-muted-foreground">Flat shipping rates and VAT configuration.</p>
            </div>
            <Card>
              <CardHeader><CardTitle className="text-base">Shipping Rates</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Flat Shipping Charge (৳)">
                    <Input type="number" min="0" value={shippingChargeAmount} onChange={(e) => setShippingChargeAmount(e.target.value)} />
                  </Field>
                  <Field label="Free Shipping Above (৳)">
                    <Input type="number" min="0" value={freeShippingThreshold} onChange={(e) => setFreeShippingThreshold(e.target.value)} placeholder="Leave blank to disable" />
                  </Field>
                </div>
                <p className="text-xs text-muted-foreground">For zone-based rates, use <a href="/admin/shipping-zones" className="underline">Shipping Zones</a>.</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">VAT / Tax</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <ToggleRow
                  label="Enable tax at checkout"
                  description="Calculated on subtotal, shown as a separate line"
                  checked={taxEnabled} onChange={setTaxEnabled}
                />
                {taxEnabled && (
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Tax Rate (%)">
                      <Input type="number" min="0" max="100" step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} placeholder="e.g. 5" />
                    </Field>
                    <Field label="Tax Label">
                      <Input value={taxLabel} onChange={(e) => setTaxLabel(e.target.value)} placeholder="VAT" />
                    </Field>
                  </div>
                )}
              </CardContent>
            </Card>
            <Button onClick={handleSaveShippingTax} disabled={isShippingTaxSaving}>{isShippingTaxSaving ? "Saving…" : "Save Shipping & Tax"}</Button>
            <div className="space-y-3 border-t pt-6">
              <h3 className="text-base font-semibold">Courier services</h3>
              <IntegrationsPanel groups={["steadfast", "carrybee", "pathao"]} />
            </div>
          </div>
        )}

        {/* Email / SMTP & Template Studio */}
        {activeTab === "email" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Email Engine & Template Studio</h2>
                <p className="text-xs text-muted-foreground">Manage Brevo transactional email delivery, test live boutique templates, and configure automated alerts.</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 py-1 px-2.5 font-semibold text-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Brevo API Connected
                </Badge>
              </div>
            </div>

            {/* Brevo Gateway Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50/90 via-sky-50/80 to-blue-50/80 border border-indigo-200/90 shadow-2xs space-y-3">
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Zap className="w-5 h-5 fill-current text-amber-300" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-indigo-950">Brevo High-Deliverability Gateway Active</h3>
                    <p className="text-xs text-indigo-800/90 mt-0.5">
                      Sender: <span className="font-semibold text-indigo-950">Mini Bunny &lt;minibunnyforu@gmail.com&gt;</span> &bull; Plan: <span className="font-semibold">300 free emails/day</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Email Template Studio Card */}
            <Card className="border-slate-200 shadow-sm overflow-hidden">
              <CardHeader className="bg-slate-50/60 border-b border-slate-100 pb-4">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-sky-600" />
                      <span>Live Boutique Email Template Studio</span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Preview and test all 14 responsive email templates crafted with the Soft Baby Boutique design system.
                    </CardDescription>
                  </div>

                  {/* Template Dropdown */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={selectedTemplateKey}
                      onChange={(e) => handleSelectTemplate(e.target.value)}
                      className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all min-w-0 sm:min-w-[240px]"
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
                    <div className="flex rounded-lg border border-slate-200 bg-white p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewDevice("desktop")}
                        className={cn(
                          "px-2.5 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors",
                          previewDevice === "desktop" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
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
                          previewDevice === "mobile" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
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
                      <RefreshCw className={cn("w-3.5 h-3.5", isLoadingPreview && "animate-spin text-sky-600")} />
                    </Button>
                  </div>
                </div>

                {/* Subject Preview Bar */}
                {previewSubject && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px]">Subject:</span>
                    <span className="font-semibold text-slate-800 bg-white border border-slate-200/80 px-2.5 py-1 rounded-md shadow-2xs font-sans">
                      {previewSubject}
                    </span>
                  </div>
                )}
              </CardHeader>

              <CardContent className="p-0 bg-slate-100/70">
                {/* Visual Iframe Frame */}
                <div className="p-4 sm:p-6 flex justify-center items-start min-h-[520px]">
                  <div
                    className={cn(
                      "bg-white rounded-2xl shadow-xl transition-all duration-300 border border-slate-200 overflow-hidden flex flex-col",
                      previewDevice === "desktop" ? "w-full max-w-[620px]" : "w-[375px]"
                    )}
                  >
                    {/* Frame Top Bar */}
                    <div className="bg-slate-800 text-slate-200 px-3 py-1.5 flex items-center justify-between text-[11px] font-mono select-none">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-400" />
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        <span className="ml-2 text-slate-400">Mini Bunny Email Client Preview</span>
                      </div>
                      <span>{previewDevice === "desktop" ? "600px" : "375px"}</span>
                    </div>

                    {/* Rendered HTML */}
                    <iframe
                      srcDoc={previewHtml}
                      title="Email Template Preview"
                      className="w-full h-[580px] border-none bg-slate-50"
                      sandbox="allow-same-origin allow-scripts"
                    />
                  </div>
                </div>

                {/* 1-Click Test Sender Footer */}
                <div className="p-4 bg-white border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">Send Test Email:</span>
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

            {/* Automation Rules */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Automated Customer Journeys & Cart Recovery</CardTitle>
                <CardDescription>
                  Automatically re-engage shoppers who left items in their cart with 1h & 24h recovery emails and 1-click auto-applying discounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ToggleRow
                  label="Send abandoned cart recovery emails"
                  description="Automatically emails saved carts 1 hour and 24 hours after checkout abandonment."
                  checked={abandonedCartEmailEnabled} onChange={setAbandonedCartEmailEnabled}
                />
                <ToggleRow
                  label="Send an SMS reminder 2 hours after abandonment"
                  description="Texts shoppers who left a phone number at checkout, with a link back to their cart. Needs SMS set up under Integrations. Sent once per cart."
                  checked={abandonedCartSmsEnabled} onChange={setAbandonedCartSmsEnabled}
                />

                {abandonedCartEmailEnabled && (
                  <div className="pt-2 border-t border-slate-100 space-y-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">24-Hour Incentive Coupon Configuration</p>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
                            className="w-full h-10 px-3 rounded-md border border-slate-200 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900"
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

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Timing and messages</p>
                  <p className="text-xs text-slate-500">You can write {"{name} {items} {total} {link}"} in any message, and {"{coupon} {discount}"} in the second email. A blank box goes back to the standard wording.</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                <Button onClick={handleSaveAbandonedCart} disabled={isAbandonedCartSaving}>
                  {isAbandonedCartSaving ? "Saving…" : "Save Automation & Coupon Settings"}
                </Button>
              </CardContent>
            </Card>

            {/* Custom SMTP Configuration */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Custom SMTP Server (Optional Override)</CardTitle>
                <CardDescription>By default, emails route through the high-speed Brevo REST API. You can configure custom SMTP below if desired.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <Field label="SMTP Host"><Input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="smtp.gmail.com" /></Field>
                  </div>
                  <Field label="Port"><Input type="number" value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} placeholder="587" /></Field>
                </div>
                <ToggleRow
                  label="Use SSL/TLS (port 465)"
                  description="Disable to use STARTTLS on port 587"
                  checked={smtpSecure} onChange={setSmtpSecure}
                />
                <div className="grid grid-cols-2 gap-4">
                  <Field label="SMTP Username"><Input value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} placeholder="noreply@store.com" /></Field>
                  <Field label="SMTP Password"><Input type="password" autoComplete="new-password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder="App password" /></Field>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="From Name"><Input value={smtpFromName} onChange={(e) => setSmtpFromName(e.target.value)} placeholder="Mini Bunny" /></Field>
                  <Field label="From Email"><Input type="email" value={smtpFromEmail} onChange={(e) => setSmtpFromEmail(e.target.value)} placeholder="minibunnyforu@gmail.com" /></Field>
                </div>
                <Field label="Admin Notification Email" hint="Receives an alert every time a new order is placed.">
                  <Input type="email" value={adminNotificationEmail} onChange={(e) => setAdminNotificationEmail(e.target.value)} placeholder="minibunnyforu@gmail.com" />
                </Field>
                <Button onClick={handleSaveSmtp} disabled={isSmtpSaving}>{isSmtpSaving ? "Saving…" : "Save Custom SMTP Settings"}</Button>
              </CardContent>
            </Card>
            <div className="space-y-3 border-t pt-6">
              <h3 className="text-base font-semibold">SMS and WhatsApp</h3>
              <IntegrationsPanel groups={["sms", "whatsapp"]} />
            </div>
          </div>
        )}

        {/* Tracking & SEO */}
        {activeTab === "tracking" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">Marketing & SEO</h2>
              <p className="text-sm text-muted-foreground">Analytics IDs and default meta tags.</p>
            </div>
            <Card>
              <CardHeader><CardTitle className="text-base">Analytics</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Field label="Google site verification code" hint="The content value of the meta tag; separate several with a comma">
                  <Input value={googleVerification} onChange={(e) => setGoogleVerification(e.target.value)} />
                </Field>
                <Field label="Google Tag Manager" hint="GTM-XXXXXXX; separate two with a comma">
                  <Input value={gtmId} onChange={(e) => setGtmId(e.target.value)} placeholder="GTM-XXXXXXX" />
                </Field>
                <Field label="Google Analytics 4 (GA4)" hint="e.g. G-XXXXXXXXXX">
                  <Input value={ga4Id} onChange={(e) => setGa4Id(e.target.value)} placeholder="G-XXXXXXXXXX" />
                </Field>
                <Field label="Meta Pixel ID" hint="e.g. 123456789012345">
                  <Input value={metaPixelId} onChange={(e) => setMetaPixelId(e.target.value)} placeholder="123456789012345" />
                </Field>
                <Field label="Microsoft Clarity ID" hint="e.g. abc123xyz">
                  <Input value={clarityId} onChange={(e) => setClarityId(e.target.value)} placeholder="abc123xyz" />
                </Field>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Catalogues & Search Console</CardTitle></CardHeader>
              <CardContent className="space-y-4">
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
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-base">Default SEO</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Field label="Site Title">
                  <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Mini Bunny | Made with Love for Little Ones" />
                </Field>
                <Field label="Meta Description">
                  <textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} rows={3}
                    className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
                  <p className="text-xs text-muted-foreground mt-1">{metaDescription.length}/160 characters</p>
                </Field>
              </CardContent>
            </Card>
            <Button onClick={handleSaveTracking} disabled={isTrackingSaving}>{isTrackingSaving ? "Saving…" : "Save Marketing & SEO"}</Button>
            <div className="space-y-3 border-t pt-6">
              <h3 className="text-base font-semibold">Meta server-side tracking</h3>
              <IntegrationsPanel groups={["meta"]} />
            </div>
          </div>
        )}

        {/* Staff */}
        {activeTab === "staff" && (
          <div className="space-y-6">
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
                <Table>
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
                          <TableCell className="text-muted-foreground">{staff.email}</TableCell>
                          <TableCell>
                            <Select value={staff.role} onValueChange={(val) => handleRoleChange(staff.id, val || "")}>
                              <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue /></SelectTrigger>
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
          </div>
        )}
      </div>
    </div>
  )
}

// Small helper components
function Field({ label, hint, indent, children }: { label: string; hint?: string; indent?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("space-y-1.5", indent && "ml-4 pl-4 border-l border-border")}>
      <label className="flex items-center gap-2 text-sm font-medium">
        {label}
        {hint && <span className="text-xs text-muted-foreground font-normal">{hint}</span>}
      </label>
      {children}
    </div>
  )
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-4">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  )
}
