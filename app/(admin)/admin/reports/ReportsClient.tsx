"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  AreaChart, Area, BarChart, Bar, ResponsiveContainer,
  XAxis, YAxis, Tooltip, CartesianGrid, Cell, PieChart, Pie,
} from "recharts"
import {
  TrendingUp, ShoppingCart, DollarSign, Users, Download,
  FileSpreadsheet, ArrowUpRight, Receipt, Package, CheckCircle2,
  Calendar, CreditCard, ChevronRight, Layers,
} from "lucide-react"
import { AdminPageHeader } from "@/components/admin/ui/AdminPageHeader"
import { Sections } from "@/components/admin/ui/Sections"
import { StatCard } from "@/components/admin/ui/StatCard"
import { AdminCard } from "@/components/admin/ui/AdminCard"
import { toast } from "sonner"
import { Button } from "@/components/admin/ui/Button"

function fmt(n: number) {
  return `৳${Math.round(n || 0).toLocaleString()}`
}

function CustomChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-border bg-primary/95 p-3 text-xs text-white shadow-xl backdrop-blur-md">
      <p className="font-semibold text-muted-foreground mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || "#0284c7" }} />
          <span className="text-muted-foreground capitalize">{entry.name}:</span>
          <span className="font-bold font-mono text-white">
            {entry.name?.toLowerCase().includes("orders") ? entry.value : fmt(entry.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

export function ReportsClient() {
  const [range, setRange] = useState("30")
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [range])

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/reports?range=${range}`)
      if (!res.ok) throw new Error()
      const json = await res.json()
      setData(json)
    } catch (error) {
      setData(null)
      toast.error("Could not load the report")
    } finally {
      setLoading(false)
    }
  }

  const handleExportCSV = () => {
    if (!data?.exportData || data.exportData.length === 0) {
      toast.error("No report data available to export")
      return
    }

    const headers = ["OrderNumber", "Date", "Status", "Customer", "Phone", "PaymentMethod", "PaymentStatus", "Subtotal", "Discount", "Shipping", "Total"]
    const csvContent = [
      headers.join(","),
      ...data.exportData.map((row: any) => [
        `"${row.OrderNumber || ""}"`,
        `"${row.Date || ""}"`,
        `"${row.Status || ""}"`,
        `"${(row.Customer || "").replace(/"/g, '""')}"`,
        `"${row.Phone || ""}"`,
        `"${row.PaymentMethod || ""}"`,
        `"${row.PaymentStatus || ""}"`,
        row.Subtotal,
        row.Discount,
        row.Shipping,
        row.Total,
      ].join(",")),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.setAttribute("download", `mini_bunny_financial_report_${range}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success("Financial report downloaded successfully!")
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Profit & loss"
        description="Sales, costs, expenses and what is left as profit."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Range quick filter pills */}
            <div className="flex flex-wrap items-center bg-card border border-border rounded-xl p-1 shadow-xs">
              {[
                { id: "today", label: "Today" },
                { id: "7", label: "7 Days" },
                { id: "30", label: "30 Days" },
                { id: "90", label: "90 Days" },
                { id: "this_month", label: "This Month" },
                { id: "all", label: "All Time" },
              ].map(item => (
                <button
                  key={item.id}
                  aria-pressed={range === item.id}
                  onClick={() => setRange(item.id)}
                  className={`min-h-10 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    range === item.id
                      ? "bg-primary text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <Button onClick={handleExportCSV} disabled={loading || !data}><Download className="w-4 h-4" /> Export CSV</Button>
          </div>
        }
      />

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center text-sm text-muted-foreground">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3" />
          <p>Loading the report…</p>
        </div>
      ) : !data ? (
        <div className="py-16 text-center text-danger text-sm font-medium">
          Failed to load reports. Please try refreshing.
        </div>
      ) : (
        <>
          {/* ── KPI Stat Cards ──────────────────────────────────────────────── */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Sales"
              value={fmt(data.pnl.revenue)}
              sub={`${data.summary.totalOrders} total completed orders`}
              icon={TrendingUp}
              color="info"
            />
            <StatCard
              title="Cost of goods"
              value={fmt(data.pnl.cogs)}
              sub="Inventory unit cost deductions"
              icon={Package}
              color="neutral"
            />
            <StatCard
              title="Expenses"
              value={fmt(data.pnl.expenses)}
              sub={`${data.pnl.expensesByCategory.length} active expense categories`}
              icon={Receipt}
              color="neutral"
            />
            <StatCard
              title="Profit"
              value={fmt(data.pnl.netProfit)}
              sub={`${data.pnl.netMarginPct}% Net Return on Revenue`}
              icon={DollarSign}
              color="success"
            />
          </div>

          <Sections layout="tabs" label="Report sections" sections={[
            { id: "pnl", label: "Profit and loss", content: (
          <AdminCard
            title="Profit and loss"
            description="From sales down to profit, after product costs and expenses"
            actions={
              <Link
                href="/admin/expenses"
                className="text-xs font-semibold text-bunny-blue hover:underline flex items-center gap-1"
              >
                Log an expense <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 pt-2">
              <div className="p-4 rounded-xl bg-muted border border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase">Gross Sales</p>
                <p className="text-xl font-bold font-mono text-foreground mt-1">{fmt(data.pnl.grossSales)}</p>
                <p className="text-xs text-muted-foreground mt-1">Catalog pricing subtotal</p>
              </div>

              <div className="p-4 rounded-xl bg-danger-soft border border-danger-line/60">
                <p className="text-xs font-semibold text-danger uppercase">Discounts Applied</p>
                <p className="text-xl font-bold font-mono text-danger mt-1">- {fmt(data.pnl.discounts)}</p>
                <p className="text-xs text-danger mt-1">Promo codes & rules</p>
              </div>

              <div className="p-4 rounded-xl bg-secondary/50 border border-info-line/60">
                <p className="text-xs font-semibold text-primary uppercase">Shipping Fees</p>
                <p className="text-xl font-bold font-mono text-primary mt-1">+ {fmt(data.pnl.shippingCollected)}</p>
                <p className="text-xs text-primary mt-1">Collected from buyers</p>
              </div>

              <div className="p-4 rounded-xl bg-warning-soft border border-warning-line/60">
                <p className="text-xs font-semibold text-warning uppercase">Cost of goods</p>
                <p className="text-xl font-bold font-mono text-warning mt-1">- {fmt(data.pnl.cogs)}</p>
                <p className="text-xs text-warning mt-1">Cost price of items sold</p>
              </div>

              <div className="p-4 rounded-xl bg-success-soft border border-success-line">
                <p className="text-xs font-semibold text-success uppercase">Net Realized Profit</p>
                <p className="text-xl font-bold font-mono text-success mt-1">{fmt(data.pnl.netProfit)}</p>
                <p className="text-xs font-semibold text-success mt-1">{data.pnl.netMarginPct}% Net Return</p>
              </div>
            </div>

            {/* Expenses breakdown */}
            {data.pnl.expensesByCategory.length > 0 && (
              <div className="mt-5 pt-4 border-t border-border">
                <p className="text-xs font-bold text-foreground uppercase tracking-wider mb-2.5">
                  Operating Expenses Recorded in Period ({fmt(data.pnl.expenses)})
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {data.pnl.expensesByCategory.map((c: any) => (
                    <div key={c.name} className="px-3 py-1.5 rounded-lg bg-muted border border-border text-xs flex items-center gap-2">
                      <span className="text-muted-foreground">{c.name}:</span>
                      <span className="font-bold font-mono text-foreground">{fmt(c.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </AdminCard>

            ) },
            { id: "timeline", label: "Revenue timeline", content: (
          <AdminCard
            title="Revenue Timeline"
            description="Daily income curve across selected date period"
          >
            {data.revenueData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-muted-foreground">
                No revenue records in this timeframe
              </div>
            ) : (
              <div className="pt-2">
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={data.revenueData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="reportGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                      interval={Math.floor(data.revenueData.length / 7)}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#64748b" }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={v => v === 0 ? "৳0" : `৳${(v / 1000).toFixed(0)}k`}
                    />
                    <Tooltip content={<CustomChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue"
                      stroke="#0284c7"
                      strokeWidth={2.5}
                      fill="url(#reportGrad)"
                      dot={false}
                      activeDot={{ r: 5, fill: "#0284c7", stroke: "#ffffff", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </AdminCard>

            ) },
            { id: "products", label: "Products and payments", content: (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Top 10 Best Sellers */}
            <div className="lg:col-span-2">
              <AdminCard
                title="Top 10 Best Selling Products"
                description="Ranked by total revenue with units sold and estimated gross margin"
              >
                {data.topProducts.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">No product sales in this period</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-muted-foreground uppercase font-semibold">
                          <th className="py-2.5 px-3">Product Name</th>
                          <th className="py-2.5 px-3 text-center">Units</th>
                          <th className="py-2.5 px-3 text-right">Revenue</th>
                          <th className="py-2.5 px-3 text-right">Est. Gross Margin</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.topProducts.map((p: any, idx: number) => (
                          <tr key={idx} className="hover:bg-muted transition">
                            <td className="py-2.5 px-3 font-semibold text-foreground">{p.name}</td>
                            <td className="py-2.5 px-3 text-center font-mono font-medium text-foreground">{p.units}</td>
                            <td className="py-2.5 px-3 text-right font-mono font-bold text-foreground">{fmt(p.revenue)}</td>
                            <td className="py-2.5 px-3 text-right font-mono">
                              <span className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full text-xs ${
                                p.marginPct >= 40 ? "bg-success-soft text-success" : p.marginPct >= 20 ? "bg-warning-soft text-warning" : "bg-danger-soft text-danger"
                              }`}>
                                {fmt(p.grossProfit)} ({p.marginPct}%)
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </AdminCard>
            </div>

            {/* Payment Methods */}
            <div className="lg:col-span-1">
              <AdminCard
                title="Payment Distribution"
                description="Orders split by payment channel"
              >
                {data.paymentData.length === 0 ? (
                  <div className="h-52 flex items-center justify-center text-xs text-muted-foreground">
                    No payment data recorded
                  </div>
                ) : (
                  <div className="space-y-4 pt-1">
                    <div className="h-44">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data.paymentData}
                            dataKey="value"
                            cx="50%"
                            cy="50%"
                            innerRadius={36}
                            outerRadius={64}
                            paddingAngle={3}
                          >
                            {data.paymentData.map((entry: any, i: number) => (
                              <Cell key={i} fill={entry.fill} stroke="transparent" />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomChartTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-2">
                      {data.paymentData.map((entry: any) => (
                        <div key={entry.name} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-muted">
                          <div className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.fill }} />
                            <span className="font-medium text-foreground">{entry.name}</span>
                          </div>
                          <span className="font-bold font-mono text-foreground">{entry.value} orders</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </AdminCard>
            </div>
          </div>
            ) },
          ]} />
        </>
      )}
    </div>
  )
}
