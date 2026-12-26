# Mini Bunny admin app for Android (design, awaiting approval)

## Intent
Run the shop from a phone: every admin job as a true app screen, with alerts that arrive when the app is closed. Used by the owner and staff.

## Decided by the owner
- Native app, Android only, installed from an APK file.
- Every admin page rebuilt natively (83 pages today).
- Staff sign in as they do now and see order screens only.
- Daily jobs: orders, courier booking, adding orders, products and stock.
- Alerts: new order, courier result, low stock, customer messages.
- Built on Expo's servers under the `toshiro.neil` account.

## Approaches considered
1. Installable web app: fastest, one copy to maintain. Not chosen.
2. Native daily jobs, the rest shown as web pages inside the app. Not chosen.
3. **Everything native (chosen).** Most work, and each later admin change is made twice.

## How it is built
- Expo (React Native, TypeScript) in `mobile/`, left out of the website build.
- Sign-in with the existing Supabase email and password; the token is kept in the phone's secure storage.
- The app talks only to the website's API. It never connects to the database.
- Server change: the API also accepts that token (`Authorization: Bearer`), with the same admin and staff checks.
- Server change: 65 of the 83 pages read the database while drawing the page, so each needs a data endpoint.
- Alerts use Expo push. Android needs a free Firebase project, which the owner creates.

## Stages (each ends in an APK to try)
1. Sign-in, orders list, order detail, status changes, courier booking and tracking.
2. New order (with paste-a-chat), products, photos from the camera, stock.
3. Alerts.
4. Customers, inbox, reviews, returns and exchanges.
5. Stock and purchasing: inventory, purchase orders, suppliers, labels.
6. Reports and money.
7. Marketing and content, including the homepage builder.
8. Settings.

## Not included
iPhone, Play Store listing, working without internet.

## Risks
- Stages 7 and 8 (drag-and-drop builder, long settings forms) are the hardest to do well on a phone.
- The server changes go live on the website, so each needs a push you approve.
