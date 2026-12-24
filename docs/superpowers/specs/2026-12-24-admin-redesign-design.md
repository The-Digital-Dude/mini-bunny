# Admin redesign: calm, branded, easy to move around

## Why
The admin looks plain, has no Mini Bunny branding and is confusing to navigate. It should feel premium, elegant and soothing, and work equally well on a computer and a phone.

## Your choices
Calm light look · computer and phone equally · merge similar pages · home shows today's tasks, money, charts and quick actions.

## What the audits found
- About 70 menu links, 23 of them ungrouped.
- Pending, Unpaid and Low stock badges all show **blue**: the theme turns amber, yellow and orange into brand blue.
- The admin barely uses the brand colours; headers, buttons and tables differ from page to page.
- Keyboard focus is invisible, and many pages do not fit a phone well.
- Real faults (listed under "Fix first").

Full reports are in the session scratchpad: audit-visual, audit-navigation, audit-usability.

## Approaches
1. **Foundation first, then pages (recommended).** Colours, menu and shared parts once, then apply them page group by page group. Consistent, and each stage can be checked.
2. **Rewrite page by page.** Freer layouts, but slower and likely to drift apart again.
3. **Recolour only.** Fast, but leaves the confusion.

## Look
- Scoped to admin and staff only; the shop does not change.
- Warm off-white background `#FBF9F6`, white cards, soft borders, gentle shadow.
- Navy `#0D4478` for main actions, banner blue for links, soft pink and powder blue accents.
- Real status colours: green done, amber waiting, rose problem, blue in progress.
- The shop's fonts, the logo in the menu, 40px touch targets, visible focus.

```
┌──────────────┬──────────────────────────────────────────────┐
│ Mini Bunny   │ Search (Ctrl K)                 🔔   account │
│ Home         ├──────────────────────────────────────────────┤
│ Orders    4  │ Today                                        │
│ New sale     │ [To confirm 4] [To book 7] [Messages 2] [Low]│
│ Products     │ Quick: New order · Add product · Check number│
│ Customers    │ Money: today · month · COD due · profit      │
│ Inbox     2  │ Sales trend              Top products        │
│ ▸ Delivery   │                                              │
│ ▸ Stock      │  Phone: bottom bar Home · Orders · Sale ·    │
│ ▸ Money      │  Products · Menu; tables become cards        │
│ ▸ Marketing  │                                              │
│ ▸ Website    │                                              │
│ ▸ Settings   │                                              │
└──────────────┴──────────────────────────────────────────────┘
```

## Menu and merges
Nothing is deleted and no address changes. Merged pages share one title and a tab bar:
- **Orders:** all, drafts, returns, gift orders, import.
- **Delivery:** parcels, Steadfast, Carrybee, COD money, labels.
- **Reports & money:** overview, profit and loss, profit per order, expenses, channels, traffic, export.
- **Delivery charges:** zones and rules.
- **Offers:** coupons, flash sales, automatic discounts, price rules, bundles, add-ons.
- **Inbox:** messages, questions, reviews, abandoned carts, back-in-stock.
- **Messaging setup:** WhatsApp/SMS templates and Email Studio.

Search (Ctrl K) lists every page and gets working arrow keys.

## Fix first (real faults)
1. Editing a blog post wipes its excerpt, cover, tags and category.
2. The order page books real parcels in one click; status and payment change without asking.
3. Staff see no actions on Packed orders.
4. Unsaved stock edits are lost on search or page change.
5. Product Fabric, Safety and Care fields are never saved.
6. Product CSV import breaks on commas inside quotes.
7. Destructive actions without a confirm, and "success" shown when the server refused.

## Stages and who does what
1. **Faults** above.
2. **Foundation** (one agent): colours, menu, top bar, phone bar, page header, card, table, button, field, badge, confirm box.
3. **Pages** (three agents, separate folders): orders and delivery; products, stock and customers; marketing, website, money and settings. Staff pages go with orders.
4. **Home page**, then a final check: type check, build, every page opened.

Nothing is committed or pushed until you say so.

## Limits
- I cannot sign in, so I cannot see admin screens. Please send screenshots after stage 2 and at the end.
- No database changes. New dependencies are not planned.

## Left to the builder
Exact spacing, icon choices and empty-state wording.
