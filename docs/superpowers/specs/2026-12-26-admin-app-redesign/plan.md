# Admin app redesign: plan (awaiting your approval)

Pictures of every screen: `mockups.html` in this folder. Nothing here is built yet.

## Who and what for
You and your staff, on Android phones, often one-handed, between customer messages. The main job: clear today's orders (confirm, book, follow up) without hunting.

## What is wrong with the app today
| Problem | Fix |
|---|---|
| Opens on a plain list; nothing says what needs doing | **Today** screen with a to-do list and counts |
| Text-only tabs, no icons | 5-item bottom bar with icons, New order in the middle |
| "Sign out" on every screen | Moved to **More** |
| Order cards are dense and all look alike | Day groups, status tag, parcel progress bar |
| Order screen has a stack of equal buttons | One main "next step" button fixed at the bottom |
| New order is one very long form | 3 steps: Customer, Products, Check |
| Products is a text-heavy list | Picture grid with stock filters |
| No place to see past alerts | **Alerts** screen behind the bell |
| Pop-up boxes for every result | Short message at the bottom; pop-ups only for risky actions |
| Blank screen while loading | Placeholder cards |

## Design
- **Signature:** the five-step parcel bar (New, Confirmed, Packed, Courier, Done) on every order. It is the one thing to recognise the app by; the rest stays quiet.
- **Colours:** shop blue `#1F74B2`, navy `#0D3B66`, bunny blush `#F7A1B3`, fur cream `#FDF0E6` (picture backgrounds), paper `#F2F6FA`, ink `#10243A`. Green and red only for results. No orange or yellow.
- **Type:** Nunito (heavy, rounded) for titles and money; Hind Siliguri for everything else, so Bangla and English sit together properly.
- **Touch:** every control at least 48px; main actions within thumb reach.
- **Staff:** Today (orders only), Orders, More.

## Approaches considered
1. **Own small component set (recommended).** Exactly the look in the mockups, light app, full control. More code of our own.
2. **Ready-made kit (React Native Paper).** Faster, but looks like a generic Android app, which is the complaint.
3. **Show the website inside the app.** Quickest, but slow and not app-like, and you asked for native screens.

## New abilities the design needs
| Ability | Website change |
|---|---|
| Today counts and sales | New read-only endpoint |
| Alerts list, mark read | Existing notifications endpoint |
| Filters: to book, with courier | Extend the orders endpoint |
| "No answer" on an order | Existing confirmation-queue logic, exposed to the app |
| Low stock, sold out, hidden filters | Extend the products endpoint |
| Add or remove a size, remove a photo | Extend the product endpoint |

No database changes.

## Build order
1. **Look and navigation:** colours, type, icons, shared pieces, bottom bar, More, sign-in.
2. **Orders:** Today, list, order screen, alerts list.
3. **New order** in three steps.
4. **Products:** grid, edit, add.
5. **Checks:** type check, bundle, website build, new app file.

Each step is checked before the next. Website changes are pushed only after you say so.

**One more install:** icons and fonts need a new app file. Later design tweaks arrive by themselves.

**Not checked by me:** I have no Android phone or emulator here, so how it looks and feels on a device needs your eyes after step 1.

## Not included
Reports, marketing, settings and the homepage builder stay on the website (later stages). No dark mode, no iPhone.

## Please decide
1. Header style **A** (light) or **B** (navy)? I suggest A.
2. Is **Today** the right first screen, or should it open straight on Orders?
3. Anything you do every day that is missing from these screens?
