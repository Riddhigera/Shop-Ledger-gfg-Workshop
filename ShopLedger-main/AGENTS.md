# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express point-of-sale app. `server.js` configures Express and mounts the API; `config.js` contains shop, tax, inventory, and coupon settings. HTTP handlers live in `routes/` (`orders.js`, `products.js`, `customers.js`, `reports.js`). Business logic belongs in `lib/`, including pricing, tax, inventory, Khata ledger, reporting, invoice rendering, and JSON storage. The browser interface is in `public/` (`index.html`, `js/app.js`, `css/style.css`). `data/db.json` is the local data store. `docs/` contains project documentation and diagrams. There is no dedicated test directory currently.

## Build, Test, and Development Commands

- `npm install` installs dependencies declared in `package.json`.
- `npm start` runs the Express server at the configured port (default `3000`).
- `npm test` is currently a placeholder that exits with “no test specified”; do not treat it as a passing test suite.

Run the server only with a local data copy when experimenting: the app writes changes directly to `data/db.json`.

## Coding Style & Naming Conventions

Match the existing CommonJS JavaScript style: two-space indentation, semicolons, single-quoted strings, and `var` declarations. Use lower camel case for functions and variables, and descriptive file names such as `inventory.js` or `gst-reconciliation`. Keep route handlers focused on request validation and orchestration; put reusable calculations and business rules in `lib/`. Preserve the existing API response shapes unless a change intentionally updates the UI too. No formatter or linter is configured.

## Testing Guidelines

No test framework or coverage threshold is configured. For changes to pricing, tax, coupons, order handling, or invoices, manually check representative cases and add automated coverage when introducing a test setup. In particular, compare checkout totals from `lib/pricing.js` with printable invoice figures from `lib/invoice.js`; they currently use separate calculations. Do not claim `npm test` validates behavior.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout, so follow clear imperative commit subjects (for example, `Fix HSN slab lookup on invoices`). PRs should summarize user-visible behavior, list affected routes or modules, explain data-file impact, and include screenshots for UI changes. Describe verification performed and call out any calculation or schema changes.

## Security & Configuration

Do not commit real customer data or secrets. `config.js` currently contains an admin key and store details; move sensitive deployment values to environment configuration before production use. Treat `data/db.json` as persistent operational data and back it up before running changes that can write to it.
