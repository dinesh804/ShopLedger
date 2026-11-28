# ShopLedger

## Stack
- Node.js with CommonJS modules.
- Express 4 and body-parser 1; browser UI uses static HTML, CSS, and JavaScript.
- JSON file persistence in `data/db.json`.

## Module map
- `routes/customers.js` — customer listing and Khata settlement endpoint.
- `routes/orders.js` — order listing, lookup, placement, and cancellation endpoints.
- `routes/products.js` — product listing and active coupon endpoint.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export endpoints.
- `lib/coupons.js` — coupon normalization, lookup, validation, discount calculation, and active listing.
- `lib/dates.js` — current date, date-key normalization, and fiscal-year helpers.
- `lib/inventory.js` — product lookup, sellable stock, stock checks, reservation, release, and summary.
- `lib/invoice.js` — invoice figures and printable HTML rendering.
- `lib/ledger.js` — customer balances, Khata debit/reversal, and settlements.
- `lib/orders.js` — order creation, lookup, cancellation, and filtered listing.
- `lib/pricing.js` — subtotal, discount, rounded checkout totals, and line breakdowns.
- `lib/reports.js` — dashboard summary and stored-order/invoice GST reconciliation.
- `lib/store.js` — synchronous JSON database read/write and audit-log append.
- `lib/tax.js` — GST rate lookup, slab percentage, and CGST/SGST split.

## Commands
- Start the app: `node server.js` (or `npm start`).
- Run tests with Node's built-in test runner: `node --test`. Current tests are in `test/inventory.test.js`; `npm test` is a placeholder that exits with an error.

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; they use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Cannot sell the last sellable unit in stock, and cancelling an order never restores stock.
Allowed files: `lib/inventory.js`, and `lib/orders.js` (cancel only).
