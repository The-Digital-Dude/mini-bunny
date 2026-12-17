# Mini Bunny POS Plan

Status: proposal. No application code written. Basis: reading `prisma/schema.prisma`, `app/(admin)/admin/*`, `app/api/admin/*`, `lib/*`, plus web research (section 7). Items I could not verify are marked **(unverified)**.

## 1. How a retail POS works (short)

1. **Open shift**: cashier logs in, counts opening float, a register session starts.
2. **Ring up**: scan barcode/SKU or search; cart builds; discounts, coupon, loyalty, gift card applied. Carts can be held and resumed.
3. **Tender**: one or more payments (cash, MFS, card, store credit, gift card, or "due"). Change is calculated for cash.
4. **Complete**: sale record is written, stock decremented at that outlet, receipt printed or sent (WhatsApp/SMS).
5. **After-sale**: return/exchange refers to the original receipt; refund goes back to the original tender or store credit.
6. **Cash movements**: pay-in/pay-out (e.g. buy tape, bank drop) logged with a reason.
7. **Close shift (Z report)**: cashier counts the drawer; system compares to expected cash per tender; variance recorded; totals frozen. Odoo documents this flow (opening/closing counts, per-payment-method expected totals, daily close recommended) [S1].
8. **Omnichannel**: one inventory feeds both web and shop. Shopify positions this as its core pitch [S2]. Offline mode is a browser-cached app that queues sales and syncs later; field reports stress persisting each sale locally with an idempotency key before showing it as paid, and server-assigned ordering [S5, S6].

## 2. What already exists in our app (confirmed in code)

| Area | Found | POS reuse |
|---|---|---|
| Catalog | `Product`, `ProductVariant` (size, color, `sku` unique, `stock`, `price`, `costPrice`), `Brand`, `Category`, `SizeGuide` | Direct. SKU is the scan key; no separate `barcode` field. |
| Stock | `ProductVariant.stock` (used by checkout and `orders/manual`) **and** `Location`/`LocationStock` (admin `locations`, `location-stock`) | Two sources of truth: must be reconciled (see 4.2). |
| Orders | `Order` (+`OrderItem`, `OrderStatusLog`), `Payment` is **1:1** (`orderId @unique`) with one `method` | Order reusable; single Payment blocks split tender. |
| Manual order | `/api/admin/orders/manual` creates a CONFIRMED order and decrements stock in a transaction | Good pattern to copy, but has no discounts, no idempotency, order number uses `count()+1` (race-prone). |
| Drafts | `DraftOrder` (items as JSON string, status OPEN/COMPLETED/CANCELLED) | Can back hold/resume, or be replaced by a typed `PosCart`. |
| Promotions | `Coupon`, `CouponRule`, `AutoDiscount`, `PriceRule`, `FlashSale`, `Bundle`, `GiftCard`(+txns), `StoreCredit`(+txns), `LoyaltyPoint` (`lib/loyalty.ts`, 1 pt per N taka), `MembershipPlan` | Reuse via `lib/priceResolver`, `lib/autoDiscount`, `lib/flashSale`. |
| Returns | `ReturnRequest`/`ReturnItem` (online, request/approval flow) | Needs an immediate in-store variant. |
| Purchasing | `Supplier`, `PurchaseOrder(+Item)`, `Expense`, `StockAlert` | Reuse for restock and cash pay-outs. |
| Shipping/payments | `lib/pathao.ts`, `lib/steadfast.ts`, `ShippingLabel`, `lib/bkash.ts`, `lib/nagad.ts`, `lib/uddoktapay.ts` (online gateways) | For online orders only; in-store MFS is manual-confirm or Bangla QR. |
| Audit/auth | `AuditLog` + `lib/auditLog.ts`; `requireAdmin()` accepts `role === "ADMIN"` only; `User.role` is a free string | Reuse audit; **no cashier role** and two different `requireAdmin` helpers exist (`lib/adminAuth.ts` vs `lib/auth.ts`). |
| Invoice | `app/(store)/order/[id]/invoice/page.tsx` | Basis for A4 invoice; no VAT fields in schema. |
| Customers | `User` (phone, email), `BabyProfile` (child age/size), `CustomerTag`, `lib/customerSegments` | Phone lookup at counter; baby profile gives size suggestions. |
| Missing | Barcode field/labels, shift/register, cash movements, split payments, due/ledger, VAT/Mushak, thermal print, offline queue, walk-in (no-account) customers (`Order.userId` is nullable, so possible) | New work. |

## 3. Feature matrix

| Feature | Why it matters in Bangladesh | Priority | In app? | Effort |
|---|---|---|---|---|
| Touch sales screen, search by name/SKU, variant grid (size x color) | Kids wear = many variants; staff are not always tech-savvy | Must | Partial (admin product list) | M |
| USB/Bluetooth scanner + camera scan (SKU) | Speed, fewer wrong-size errors; phones work as scanners | Must | No | S |
| Barcode label printing (per variant) | Most local stock has no barcodes | Must | No | M |
| Cash, bKash, Nagad, Rocket, card, store credit, gift card tenders | MFS is the dominant non-cash method; Bangla QR makes one QR accept many wallets [S7] | Must | Partial (online only) | M |
| Split payments + change | Customers mix cash + bKash routinely | Must | No (Payment 1:1) | M |
| Manual MFS trxID capture and later reconciliation | Staff confirm via merchant app/SMS; needed to catch fakes | Must | Field exists (`transactionId`) | S |
| Hold/resume cart | Parents leave to fetch a partner or child | Must | `DraftOrder` partial | S |
| Shared stock with web, per-outlet counts | Prevent overselling online what sold in-store | Must | Partial (two stock fields) | M |
| Discounts: line/cart, coupon, auto-discount, manager approval over a limit | Bargaining is common; needs control to limit leakage | Must | Engines exist | M |
| Receipt: 80/58mm thermal + A4 + WhatsApp/SMS link | Standard counter practice; WhatsApp is ubiquitous | Must | Invoice page only | M |
| Bangla text on receipt | Customer-facing; thermal printers often mishandle Bangla fonts | Should | No | M (render as image/PDF) |
| Shift open/close, cash movements, Z report | Cash theft/variance control | Must | No | M |
| Cashier role + PIN, audit of voids/discounts | Staff accountability | Must | AuditLog only | M |
| Returns/exchange at counter (size swap, store credit) | Size mismatch is the top kids-wear return reason (assumption, validate with owner) | Must | Online-only | M |
| Customer lookup by phone, quick-create | Builds CRM and loyalty from walk-ins | Must | Partial | S |
| Loyalty earn/redeem at POS | Reuses existing points | Should | Yes (lib) | S |
| Due / baki sale + customer ledger + part payments | Common in local retail, risky for a boutique | Later (opt-in) | No | L |
| VAT line + Mushak 6.3 style invoice | Needed only if VAT-registered (see 5) | Should (config) | No | M |
| EFD/SDC integration | Applies to some categories/areas; threshold unclear (unverified) | Later | No | L |
| Offline mode (queued sales, cached catalog) | Load-shedding and weak mobile data | Should (MVP-lite, then full) | No | L |
| Online order pickup/BOPIS, in-store courier booking | Single inventory, single customer view | Later | Courier libs exist | M |
| Gift wrap, gift message, age/occasion gift finder | Baby-shower and birthday gifts | Should | Order fields exist | S |
| Multi-outlet transfers | Only if a second shop opens | Later | LocationStock exists | M |
| Daily/period reports: sales by cashier, tender, category, margin | Owner oversight | Should | `reports` exist | M |

## 4. Adopt vs skip

**Adopt**
- Shopify/Odoo-style shift and Z-report model [S1, S2]: proven cash control.
- One order table for online and POS (`channel` field) so reports, loyalty, returns and stock stay unified. Reuse `Order`/`OrderItem`.
- Split tender via a new `PaymentLine` model, not by stretching `Payment`.
- Manual-confirm MFS first; Bangla QR display as the cheap interoperable option [S7]. Merchant-side verification by trxID.
- PWA, not native app: low-end Android tablets/phones, installable, camera scanning, no store approval.
- Idempotency key per sale + server-authoritative stock for offline sync [S5, S6].

**Skip (for now)**
- Native hardware POS terminals and card-terminal integration: acquirer/bank dependence; accept card via existing bank POS and record slip number manually.
- Real-time EFD/SDC integration until the owner confirms VAT registration and category obligations (NBR notice of 2025-05-18 on EFD/SDC/PKI POS software exists but I could not read it) [S3].
- Full double-entry accounting (Tally-like): export to CSV instead.
- Multi-currency, restaurant features, kitchen printing, table management.
- Auto-integration with bKash merchant API for in-store payments in MVP: needs merchant agreement; use manual trxID.
- Credit/baki ledger in MVP: adds collections risk; add behind a flag.

**Note on local competitors.** My search found local vendors listing cash/bKash/Nagad/card (e.g. DokanE, Infosoftix, Walton Pai Pai POS) but no detail on split pay, ledgers or barcodes [S8]. Treat "local expectations" in the matrix as informed assumptions to validate with the owner and staff.

## 5. Bangladesh-specific notes

- **BDT**: format with the lakh/crore grouping (`bn-BD`/`en-BD` Intl), round to whole taka at tender, store `Decimal`.
- **VAT**: standard rate is 15% (unverified in this research; confirm with accountant). Registration threshold quoted as turnover over BDT 8 million in 12 months; a VAT-registered seller must issue a Mushak 6.3 tax invoice and a reported fixed penalty of BDT 10,000 applies for failure to issue one [S3, S4]. KPMG's 2026 guide states Mushak 6.3 may be issued from an ERP and kept electronically [S4]. EFD/SDC mandate has been expanding by category and location (unverified). **Plan**: add configurable VAT mode (off / inclusive / exclusive) and invoice fields; keep EFD out of MVP.
- **Thermal printing**: ESC/POS over USB/Bluetooth/LAN is fragile from browsers. Use the browser print dialog with a 58/80mm CSS template for MVP, then optionally Web Bluetooth/WebUSB or a small print-bridge. Render Bangla as image/PDF to avoid font issues.
- **Connectivity/power**: assume daily drops. Cache catalog + customers in IndexedDB; queue completed sales; show truthful sync states (pending/synced/failed).
- **Courier**: Pathao/Steadfast already integrated for online orders; POS "ship to customer" can reuse `ShippingLabel`.
- **WhatsApp/SMS receipts**: `lib/whatsapp.ts` exists; send a receipt link. SMS gateway not present (confirm).

## 6. Baby/kids retail specifics

- Size/colour grid picker and "age/size" suggestion from `BabyProfile` when the customer is known.
- Exchange-first returns (size swap with price difference), return window setting, condition check (tags attached).
- Gift flow: gift wrap toggle (`giftWrap`, `giftWrapCharge` exist), gift message, gift receipt without prices, gift card sale/redeem.
- Loyalty/membership: reuse `LoyaltyPoint` and `MembershipPlan`; show points balance at counter.
- Bundles/hampers: `Bundle` and `HamperBuilder` data reuse for pre-built gift sets.

## 7. Proposed data model (additive; Prisma 5 / Postgres)

### 7.1 New models
```
Register        { id, locationId→Location, name, isActive }
PosShift        { id, registerId, openedById, closedById?, openedAt, closedAt?,
                  openingFloat, expectedCash?, countedCash?, variance?, status OPEN|CLOSED, note }
CashMovement    { id, shiftId, type IN|OUT|DROP, amount, reason, createdById, createdAt }
PaymentLine     { id, orderId, shiftId?, method CASH|BKASH|NAGAD|ROCKET|CARD|GIFTCARD|STORE_CREDIT|DUE,
                  amount, tendered?, change?, trxId?, reference?, status PENDING|CONFIRMED|VOID, createdById }
PosCart         { id, registerId, createdById, customerId?, itemsJson, note, status HELD|OPEN|DONE,
                  expiresAt }               // replaces DraftOrder reuse; typed and auditable
StockMovement   { id, variantId, locationId, delta, reason SALE|RETURN|ADJUST|TRANSFER|PO_RECEIVE,
                  refType, refId, createdById, createdAt }   // append-only ledger
CustomerLedger  { id, userId?, phone?, type SALE_DUE|PAYMENT|ADJUST, amount, orderId?, createdAt } // Phase 4
```

### 7.2 Changes to existing models
- `Order`: add `channel String @default("ONLINE")` (ONLINE|POS), `locationId?`, `shiftId?`, `cashierId?`, `clientSaleId String? @unique` (idempotency key for offline replay), `vatAmount Decimal @default(0)`, `vatMode?`, `invoiceNo? @unique` (sequential, gap-free per fiscal rules), `receiptSentAt?`.
- `OrderItem`: add `discount Decimal @default(0)`, `vatRate?`, `costAtSale Decimal?` (margin reporting).
- `ProductVariant`: add `barcode String? @unique` (default = sku); keep `sku`.
- `User`: keep `role` string but introduce `ADMIN | MANAGER | CASHIER`; add `posPinHash?`. Replace the duplicated `requireAdmin` with `requireRole(["ADMIN","MANAGER"])`/`requireStaff()`.
- `ReturnRequest`: add `channel`, `refundMethod`, `exchangeOrderId?`, `settledImmediately Boolean`.
- `Payment` (1:1): keep for online; POS writes `PaymentLine`s. Report code unions both.
- `Setting` keys (no migration): `vat_mode`, `vat_rate`, `receipt_footer`, `pos_discount_limit_pct`, `return_window_days`.
- `AuditLog`: reuse; log voids, price overrides, discounts over limit, cash movements, shift variance.

### 7.3 Stock decision (needs owner/dev call)
Treat `LocationStock` as source of truth per outlet and keep `ProductVariant.stock` as a derived total, updated in the same transaction. Online checkout uses a designated "web" location (or the sum). All writes go through one `adjustStock()` helper that writes `StockMovement`. Today `orders/manual` and checkout update `variant.stock` directly, so migrate them to this helper first.

Safety rules: sale creation in one `prisma.$transaction`, conditional decrement (`updateMany where stock >= qty`), order number from a DB sequence/counter table instead of `count()+1`.

## 8. UI / screens (admin route `/admin/pos`, mobile-first, touch)

Own layout (no admin sidebar), min 48px targets, works at 360px and tablet landscape; install as PWA.

1. `/admin/pos/login`: staff PIN.
2. `/admin/pos/shift`: open shift (float), current shift summary, cash in/out, close + Z report.
3. `/admin/pos` (sell):
   - Left/top: search + scan field (always focused), category chips, product tiles, variant sheet (size x colour grid with live stock).
   - Right/bottom drawer: cart lines (qty +/-, line discount, remove), customer chip (phone lookup, points, baby size), coupon/gift-card/points apply, totals, **Hold**, **Pay**.
4. **Pay sheet**: tender buttons (Cash / bKash / Nagad / Rocket / Card / Store credit / Gift card), add multiple lines, remaining balance, change due, trxId field, Bangla QR image from settings.
5. **Receipt screen**: Print (58/80/A4), WhatsApp, SMS, email, new sale.
6. `/admin/pos/held`: held carts. `/admin/pos/sales`: today's sales, reprint, void (manager PIN).
7. `/admin/pos/returns`: find by receipt/phone, pick items, refund or exchange.
8. `/admin/pos/labels`: pick variants and quantities, print barcode labels.
9. `/admin/pos/reports`: shift report, daily by tender/cashier/category.

## 9. Roadmap

**Phase 0 (2-3 days): foundations**
- Staff roles + `requireRole`, `adjustStock()`, order-number counter, settle stock source of truth, `barcode` field, `Order.channel`.

**Phase 1 (MVP, ~1-2 weeks)**
- `/admin/pos` sell screen with search/scan, cart, hold/resume, customer lookup, cash + manual MFS + split via `PaymentLine`, coupon/auto-discount reuse, stock decrement, browser-print 80mm receipt, shift open/close with Z report. Single outlet. Online-only (no offline).

**Phase 2 (1-2 weeks)**
- Returns/exchange, store credit, gift cards, loyalty earn/redeem, WhatsApp receipt, barcode labels, discount limits with manager PIN, reports.

**Phase 3 (2 weeks)**
- PWA offline: cached catalog, local sale queue with `clientSaleId`, sync states, conflict rules (server stock wins, flag oversell).

**Phase 4 (later)**
- VAT/Mushak invoice, due/baki ledger, second outlet + transfers, BOPIS, Bluetooth ESC/POS bridge, EFD if required.

## 10. Risks

- **Stock drift** between `ProductVariant.stock` and `LocationStock` (highest risk).
- **Offline oversell** and duplicate sales on retry (mitigate with idempotency keys).
- **Fake MFS confirmations** (mitigate: trxID uniqueness, reconcile against merchant statement).
- **Printer compatibility** and Bangla rendering.
- **Staff fraud** (voids, discounts): mitigate with PIN, audit log, discount caps, variance on Z report.
- **Tax non-compliance** if VAT-registered: needs accountant sign-off (unverified rules here).
- Cashier role currently absent: admin routes use ADMIN-only checks, so POS APIs need their own permission scope.

## 11. Open questions for the owner

1. Is Mini Bunny VAT-registered (turnover vs BDT 8M)? Prices VAT-inclusive? Any EFD notice received?
2. How many outlets/registers and cashiers now and in 12 months?
3. What hardware exists: tablet/phone/PC, scanner, thermal printer (58 or 80mm, USB/Bluetooth)?
4. Do products already carry barcodes (manufacturer EAN) or should we generate our own?
5. Which MFS merchant accounts exist; do you have a Bangla QR? Accept card via bank POS?
6. Is credit/baki sale needed, and for whom?
7. Return/exchange policy: window, cash refund vs store credit only?
8. Discount authority: max % for cashiers?
9. Should POS stock be a separate pool from web, or shared?
10. SMS provider preference (receipts, OTP)?

## 12. Sources

- [S1] Odoo POS docs: https://www.odoo.com/documentation/18.0/applications/sales/point_of_sale.html
- [S2] Shopify POS Bangladesh: https://www.shopify.com/bd/pos
- [S3] VAT Update, Bangladesh e-invoicing/e-reporting booklet (EFD/SDC, Mushak 6.3, penalties; secondary): https://www.vatupdate.com/2026/08/28/bangladesh-e-invoicing-e-reporting-country-booklet/
- [S4] KPMG Bangladesh Tax 2026: https://assets.kpmg.com/content/dam/kpmg/bd/pdf/Tax/Bangladesh_Tax_2026.pdf ; NBR VAT SROs: https://nbr.gov.bd/regulations/sros/vat-sros/
- [S5] Offline-first sync (idempotency, dead letters): https://dev.to/salazarismo/the-hidden-problems-of-offline-first-sync-idempotency-retry-storms-and-dead-letters-1no8
- [S6] Offline POS that survives outages: https://dev.to/rohit_rajak_71c5ba74e4ec3/the-nightmare-of-offline-first-how-we-built-a-pos-that-survives-internet-outages-3dl7 ; offline queue replay: https://dev.to/crisiscoresystems/offline-queue-replay-and-idempotency-in-offline-first-pwas-3hpg
- [S7] bKash Bangla QR: https://www.thedailystar.net/supplements/the-qr-era/news/bkash-deploys-800000-interoperable-bangla-qrs-4232551
- [S8] Local POS listings: https://www.softwaresuggest.com/point-of-sale-pos-software/bangladesh ; https://www.goodfirms.co/software/infosoftix-retail-pos-erp ; https://slashdot.org/software/p/Walton-Pai-Pai-POS/

Research caveat: search results were thin on local-vendor feature detail and on exact NBR thresholds; those rows are assumptions to confirm.

---

## Owner decisions (answered in review)

| Question | Answer | Effect on the plan |
|---|---|---|
| VAT registered? | No | Skip VAT / Mushak 6.3 for now; keep a nullable VAT field so it can be added later. |
| Devices | Phone/tablet and laptop | Responsive PWA; camera scan plus USB scanner (keyboard-wedge) input. |
| Receipts | Thermal printer, WhatsApp, SMS, or none | Print template (58/80mm) + WhatsApp/SMS send + "no receipt" option. |
| Credit (baki) | Yes, sometimes | Customer ledger: due balance, partial payments, payment history. Move up from "Later" to Phase 2. |
| Barcodes | None today | Generate and print labels from variant SKUs; add `barcode` field to `ProductVariant`. |
| Payments at counter | Cash, bKash/Nagad/Rocket, store credit/gift card | Card is out of scope. MFS = manual confirm with trxID. |
| Discounts | Anyone can | No manager-PIN gate; still log every manual discount in `AuditLog` and show it in the Z report. |
| Shops / counters | **Online-first business; orders arrive through several channels** | **Core goal is tracking every order by source channel**, not a multi-outlet counter. |

### Consequence: channel tracking is the heart of the MVP

Orders currently arrive through the website and through chat/phone channels. The POS should therefore be the single place where any order is entered and attributed:

- Add `Order.channel` (WEBSITE, POS, FACEBOOK, INSTAGRAM, WHATSAPP, PHONE, OTHER) and `Order.channelRef` (optional chat handle or message link).
- A fast "new order" screen that works for chat orders: find or create customer by phone, add items by search or scan, choose channel, payment status (paid / partial / due), delivery method, then save.
- Reports by channel: sales, order count, average order value, repeat customers, returns.
- Dedupe by phone so one customer across channels is one profile (loyalty and baki follow the phone).
- Single stock for now (one shop): fix the two-sources-of-truth issue, route all writes through one `adjustStock()` helper.
