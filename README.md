# Nimsara Construction Desk

An offline Windows desktop workspace for Nimsara Construction, a Sri Lankan stone crusher and construction materials business. The app keeps dispatches, customers, aggregate stock, production, payments, vehicles, expenses and reports in a local SQLite database.

## Run the desktop app

Requirements: Windows 10/11, Node.js 22.12 or later for building from source, and npm. Electron 45 embeds Node.js for the installed desktop app.

```powershell
npm install
npm run dev
```

Create a Windows installer:

```powershell
npm run dist
```

The installer is written to `release/`. It is a per-user NSIS installer and can be installed to a chosen folder. Building a production installer on Windows is recommended. An unsigned build may show a Windows SmartScreen warning until the installer is code-signed.

## First sign-in

On the first launch, create the owner account with a name, username and password. There is no default password. Use a unique password with at least eight characters. The owner can add separate staff accounts under **Settings → Staff accounts**, including a separate **Developer** account with full access.

The password is salted and hashed locally with scrypt. The main process enforces each role's permissions; the renderer does not get direct access to Node.js or SQLite.

## Getting started at the plant

1. Open **Settings** and confirm the business name, phone numbers, address and receipt prefix.
2. Open **Stock & production**. The four materials shown on the supplied card are preloaded: 3/4 Metal, 1/2 Metal, Stone Dust and ABC. They start with the editable unit “Cube” and with zero prices and stock because no prices or stock levels were supplied; confirm the units before entering material.
3. Edit each material to set its selling unit, price and optional low-stock alert.
4. Record an opening stock adjustment or log new production. A reason is required for adjustments.
5. Add customers and regular vehicles as needed. A dispatch can also be recorded as a walk-in without a customer or saved vehicle.
6. Create dispatch receipts, record payments, and collect balances later from **Dispatch history**.

Quantity is tracked in the unit selected for each product. The app does not convert cubes, tonnes, trips or other units. Tax starts at 0%; set a rate in Settings only after confirming what applies to the business. A customer credit limit of 0 means no limit is enforced.

## Daily records

- **Dispatches:** item quantities, charged prices, discounts, optional tax, customer and vehicle details, and the amount received are saved together. Each receipt keeps its product name, code, unit and price snapshot if the catalogue changes later. Stock is deducted in the same database transaction.
- **Payments:** collect a balance against an open receipt. Refunds or corrections are logged as payment reversals with a reason and method.
- **Void:** an unpaid dispatch can be voided with a reason; its stock is returned through a stock movement. Paid amounts must be reversed first.
- **Stock:** production and adjustments update on-hand values and add a timestamped movement. Stock cannot be adjusted below zero or sold below zero.
- **Expenses:** record fuel, repairs, wages and other operating costs. Reports subtract recorded reversals and expenses from collections to show net cash movement.
- **Reports:** view sales, collections, reversals, expenses, balances, product sales, current stock and audited activity by date range. Export dispatch, product or stock summaries as CSV for spreadsheet use.
- **Receipts:** open a dispatch and choose **Print receipt**. The print view is formatted for a narrow thermal receipt and can also be printed to PDF using Windows' print dialog.

## Roles

| Role | Access |
| --- | --- |
| Owner | All records, staff, settings, backups and reversals |
| Developer | Full access to records, staff, settings, backups and reversals |
| Manager | Daily operations, product prices, expenses, reports and reversals |
| Cashier | Customers, dispatches and payments |
| Dispatcher | Dispatches, fleet, production and stock movements |

Each account can change its own password. The owner account cannot be disabled from Staff accounts. Important record, stock, payment, settings and permission changes are recorded in the audit log.

## Data location, backup and restore

The database is stored outside the app installation folder at:

```text
%APPDATA%\NimsaraConstructionDesk\nimsara.sqlite
```

The database remains in place when the application is upgraded or reinstalled. **Settings → Backup & restore** can create a manual encrypted backup, restore a backup, or open the data folder. The app also creates an encrypted daily backup while it is open and retains the configured number of automatic copies (3–60, default 14).

Backups use AES-256-GCM encryption with a key protected by Windows credential storage. This means a backup can be opened by the same Windows user account on the same computer. Copy a backup to another drive for safekeeping. Before a restore, the app verifies the database and saves the current database alongside it; after a successful restore, sign in with an account included in the backup.

## Defaults and current limits

- Business identity defaults use the name, LKR currency, Sri Lanka time zone, contact details, location and material names visible in the supplied card image. Confirm these under Settings before printing receipts.
- No catalog prices, opening stock, tax rate, customers, vehicles, sales or staff are fabricated.
- The app works offline on one Windows computer. Its database is currently local; online database sync, email delivery, update hosting and automatic in-app updates are not configured. A hosted database needs a provider project before the app can connect.
- CSV files are not encrypted and should be handled as business records. The full-database backup format is encrypted.

## Project layout

```text
desktop/main.cjs      Electron main process, SQLite, permissions, backups
desktop/preload.cjs   Narrow, explicit IPC API
desktop/renderer.js   Forms, lists, receipt and report workflows
desktop/styles.css    Application interface and receipt print styles
desktop/index.html    Local application entry point and content policy
```
