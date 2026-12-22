# Creditor & Debtor Tracking Web App — Design Document

**Date:** 2026-12-19  
**Target Directory:** `C:\Users\HP\Desktop\creditor-tracking-app`  
**Selected Approach:** Approach A — React + Vite (TypeScript PWA) + Browser SQLite (WASM/OPFS) + Supabase (PostgreSQL)

---

## 1. Intent & Why

Small-scale businesses in Ghana—particularly provision shops, mini-marts, pharmacies/chemical sellers, spare parts dealers, building materials shops, market traders, and wholesalers—routinely sell on credit to repeat customers. Their two biggest pain points are **slow repayments** and **bad debts / balance disputes** caused by paper notebooks and unreliable connectivity.

This app replaces paper credit notebooks with an **offline-first web app (PWA)** tailored to Ghanaian shops:
- Works instantaneously with **zero internet** via local browser SQLite.
- Focuses the home screen on **"Who to Chase Today"** instead of generic accounting screens.
- Reduces disputes using **1-tap WhatsApp credit confirmation & reminder links** and an **append-only ledger**.
- Adds a dedicated **Visualization Section** so shop owners immediately see where cash is trapped, who is exceeding credit limits, and whether collections are keeping pace with new credit.
- Syncs safely to **Cloud PostgreSQL (Supabase)** whenever signal returns.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals (v1 MVP)
1. **100% Offline-First Core:** Creating contacts, recording credit/payments, viewing ledgers, generating receipts, and rendering all Visualization charts must work with zero network access using local SQLite in the browser.
2. **Append-Only Financial Integrity:** Never overwrite balances directly. Store all money as **integer pesewas** (`100 pesewas = 1 GHS`) in immutable transaction rows (`credit_given`, `payment_received`, `credit_taken`, `payment_made`) with `client_uuid` for idempotent sync; corrections use voiding/reversing entries (`is_voided`, `void_reason`).
3. **Action-First Home Screen ("Who to Chase Today"):** Surface total owed vs. total owing, filterable overdue receivable buckets (`Due Today`, `1–7d`, `8–30d`, `31–60d`, `60d+`), and 1-tap `WhatsApp`, `Call`, and `Record Pay` actions for customers owing money.
4. **Anti-Dispute Reminders & PDFs:** 1-tap `wa.me` WhatsApp reminder and post-entry credit-confirmation messages, plus offline-generated PDF receipts/statements.
5. **Dedicated Visualization Section (`Visuals` tab):** Offline SQLite-powered visual analytics for cash flow gap, receivables aging risk, top debtors/credit limits, recovery performance, plus a concise Payables summary card.
6. **Cloud Backup & Sync:** Owner sign-in via Supabase Auth (**Google OAuth + Email/Password**) with **1 shop per account** and idempotent push/pull sync to Cloud PostgreSQL with Row-Level Security (RLS).
7. **Incremental GitHub Delivery:** Execute Steps 0–7 one milestone at a time, each with a feature branch, clean commits, `git push`, and a GitHub Pull Request (`gh pr create`) into `main`.

### Non-Goals (v1)
- Multi-staff attendant accounts, role-based permissions, and staff audit logs (deferred to Phase 2).
- Paid server-side SMS/WhatsApp API gateway (deferred to Phase 2; v1 uses free `wa.me` deep links).
- Automatic reading of Android MoMo SMS alerts (not possible from a browser PWA; Phase 2 native/webhook integration).
- Full inventory/stock management or POS barcode billing.
- Ads or selling/monetizing user ledger data.

### Anti-Goals (Failure Modes to Prevent)
- **Silent data loss or double-counting** when syncing offline transactions after reconnecting.
- **Blocking UI spinners** when the shop has no internet connection.
- **Accounting jargon** ("Debit/Credit", "Accounts Receivable") instead of plain shop terms ("Gave Credit" / "Got Payment", "Owed to You" / "You Owe").
- **Floating-point rounding errors** on GHS amounts.

---

## 3. Constraints

1. **Web / Browser PWA Environment:**
   - Must run reliably on budget Android phones (Chrome) as well as desktop browsers.
   - Browser storage uses SQLite WASM backed by OPFS (Origin Private File System) for persistence across reloads/restarts.
   - Reminders use `wa.me` deep links and `tel:` call links (no background SMS sending in v1).
2. **Intermittent Connectivity:** All primary CRUD and chart queries run locally against SQLite; Supabase sync runs asynchronously when `navigator.onLine` is true and the user is authenticated.
3. **Currency & Precision:** All monetary values stored as integer minor units (`amount_pesewas: INTEGER`), formatted as `GHS X,XXX.XX` in the UI.
4. **Local Fit:** Starter localization supports `English (en)` and `Twi (tw)` UI labels & reminder templates.

---

## 4. Architecture Approaches Considered

### Approach A — React + Vite (TypeScript PWA) + Browser SQLite (WASM/OPFS) + Supabase PostgreSQL *(Selected)*
- **How it works:** Single-page PWA built with React, Vite, TypeScript, Tailwind CSS, and `vite-plugin-pwa`. Local SQLite WASM runs inside the browser (via Web Worker + OPFS) as the primary read/write store. Supabase provides Auth and Cloud PostgreSQL with RLS and an idempotent `push/pull` sync layer.
- **Why selected:** Fastest path to a true offline-first PWA, no SSR complexity when every screen reads local SQLite, instant chart rendering, and zero-cost/low-cost static hosting + Supabase free tier for piloting with 5–10 shops.

### Approach B — Next.js Full-Stack App Router + Browser SQLite + PostgreSQL *(Not Selected for v1)*
- **How it works:** Next.js manages both the PWA client and custom `/api/sync/*` server endpoints in one repository.
- **Why not selected:** Adds server-routing and PWA service-worker caching complexity that isn't needed for v1 when Supabase handles auth and Postgres sync cleanly.

---

## 5. System Design (What Gets Built)

### 5.1 Navigation & Screens (5-Tab Mobile-First Layout)
Bottom navigation bar: `Chase` | `Ledger` | `+ Add` (primary action) | `Visuals` | `More`.
Top status bar across main views: Shop Name, Online/Offline/Syncing badge, and Lock button (4-digit local PIN lock).

1. **Onboarding & PIN Lock:**
   - First-run shop setup (Shop Name, Language `EN`/`Twi`, optional 4-digit PIN lock).
   - **PIN Lock Scope & Recovery *(Builder Call)*:** `pin_hash` is stored **strictly locally per device** (never synced to Supabase). Recovery works via a one-time 6-digit recovery code shown when enabling PIN (hashed locally) or by re-authenticating with Supabase when online/linked.
   - Optional Supabase sign-in/sign-up (**Google OAuth or Email/Password**) — users can start offline locally first and connect cloud sync anytime.
2. **`Chase` (Home — Who to Chase Today):**
   - Summary cards: **You Are Owed** (total customer receivables) and **You Owe** (total supplier payables).
   - Prioritized list focuses **strictly on money owed to the shop** (`receivables_balance > 0`).
   - Filter chips: `All Due` | `Due Today` | `1–7d` | `8–30d` | `31–60d` | `60d+`.
   - Prioritized contact cards sorted by overdue severity and balance, each with 1-tap `WhatsApp`, `Call`, and `+ Record Pay` buttons.
3. **`Ledger` (Contacts & Customer Detail):**
   - Searchable list of Customers & Suppliers (plus `'both'`) with independent receivables/payables badges.
   - Contact Detail view: Independent **Owed to You** and **You Owe** balances (even for `'both'` contacts), optional Credit Limit progress bar, simple Reliability indicator (on-time vs. overdue history), immutable Transaction Timeline (with void option + reason), `Export PDF Statement`, `Send Reminder` (for receivables), and `+ Pay Supplier` (for payables).
4. **`+ Add` (Quick Entry Modal):**
   - Toggle: `Gave Credit` / `Got Payment` (and supplier equivalents `Took Credit` / `Paid Supplier`).
   - Contact selector (or quick-create contact inline), Amount (`GHS`), Payment Channel (`Cash` / `MoMo` / `Bank`), Promised Due Date picker, Note field (with simple helper to parse plain-language due hints like "Friday" if entered).
   - Checkbox: `Send instant WhatsApp confirmation` (opens pre-filled `wa.me` message after save to reduce balance disputes).
5. **`Visuals` (Visualization Section):**
   - Top controls: Time window (`7D` | `30D` | `90D`), Filter (`All Receivables` | `Overdue Only`).
   - **Chart 1 — Cash Collected vs. Credit Given:** Grouped bar/comparison chart per day/week over the selected window, plus a plain-English Net Credit Gap banner (e.g., *"You gave GHS 1,900 more credit than you collected in the last 30 days"*).
   - **Chart 2 — Overdue Aging Breakdown:** Horizontal stacked bar + bucket summary (`Current`, `1–7d`, `8–30d`, `31–60d`, `60d+`). Tapping any bucket jumps to `Chase` filtered to those debtors.
   - **Chart 3 — Top Debtors & Credit-Limit Utilization:** Ranked horizontal progress bars of top 5–10 unpaid customers showing balance and `% of credit limit` (green `<70%`, amber `70–99%`, red `>=100%`).
   - **Chart 4 — Recovery Rate & Payment Channel Split:** Promised-date recovery percentage (how much due within the period was actually collected) + `MoMo vs. Cash` ratio bar.
   - **Payables Summary Card:** Compact card showing Total You Owe and top suppliers owed, linking to `Ledger` for supplier payments.
6. **`More` (Settings, Localization, Sync & Plan):**
   - Language toggle (`English` / `Twi`).
   - Cloud sync status (`Last synced` timestamp + `Sync Now` button + Google/Email Supabase sign-in).
   - Free-tier customer meter (`X / 25` active customers preview + Pro plan info card, without hard-locking pilot testing).
   - Local JSON/CSV backup export and PIN lock management.

### 5.2 Data Model, Balance Rules & Cloud Sync
All synced tables include `id` (UUID), `created_at`, `updated_at`, and `deleted_at` (soft delete for contacts only; transactions are never deleted—only voided).

- `businesses`: `id`, `owner_user_id` (**unique in v1 — 1 shop per account**), `name`, `currency` (`'GHS'`), `preferred_lang` (`'en' | 'tw'`)
- `contacts`: `id`, `business_id`, `type` (`'customer' | 'supplier' | 'both'`), `name`, `phone`, `credit_limit_pesewas`, `notes`, `sync_status`
- `transactions` (Append-only): `id`, `client_uuid` (unique idempotency key), `business_id`, `contact_id`, `direction` (`'credit_given' | 'payment_received' | 'credit_taken' | 'payment_made'`), `amount_pesewas` (positive integer), `channel` (`'cash' | 'momo' | 'bank'`), `note`, `promised_due_date`, `is_voided` (boolean), `void_reason`, `occurred_at`, `sync_status`
- `local_security` (local SQLite only — never synced): `pin_hash`, `recovery_code_hash`
- `sync_state` (local SQLite only): `key`, `value` (e.g., `last_pulled_at`)

**Independent Balance & Aging Rules:**
- **Receivables balance (Owed to You):** `SUM(credit_given) - SUM(payment_received)` over `is_voided = 0`.
- **Payables balance (You Owe):** `SUM(credit_taken) - SUM(payment_made)` over `is_voided = 0`.
- Even when `contacts.type = 'both'`, receivables and payables are tracked and aged independently so supplier bills never mask overdue customer debts.
- Aging for any contact with `receivables_balance > 0` is evaluated against their earliest unresolved `promised_due_date` (or earliest unpaid `credit_given` date if no promised date is set) using FIFO allocation of `payment_received` against `credit_given`.

**Ownership & Offline-to-Cloud Sync Rules:**
- **1 Shop per Account, Single-Active-Device Primary + Cloud Backup/Restore:** Each Supabase user owns 1 `business` (`owner_user_id` unique).
- **First Sign-In Merge:** If a user records local offline entries first and later signs into an existing Supabase account that already has a cloud `business`, the client remaps its local `business_id` on `contacts` and `transactions` to the cloud `business_id`, pushes all `pending` rows (idempotent by `client_uuid`), and pulls any cloud rows down.
- **Conflict Handling:** Append-only `transactions` never overwrite each other (`client_uuid` deduplicates). `contacts` metadata and `is_voided` transitions resolve by latest `updated_at` timestamp (last-write-wins).

### 5.3 Delivery Plan (One Milestone per PR)
- **Step 0:** Approved design doc, implementation plan, project scaffold, `.gitignore`, initial commit, GitHub repo creation & push to `main`.
- **Step 1 (`feat/app-shell` → PR #1):** `ui-ux-pro-max` design tokens, 5-tab mobile-first shell, offline indicator, PIN lock.
- **Step 2 (`feat/local-sqlite` → PR #2):** Browser SQLite WASM/OPFS setup, migrations, append-only ledger queries, dev seed data.
- **Step 3 (`feat/ledger-entry` → PR #3):** Contacts list, Quick Entry modal, Customer Detail timeline & voiding.
- **Step 4 (`feat/chase-reminders-pdf` → PR #4):** `Chase` prioritization, `wa.me` reminders & confirmations, offline PDF receipts/statements.
- **Step 5 (`feat/visualizations` → PR #5):** Full `Visuals` tab (4 offline SQLite-driven visualizations + drill-down filters).
- **Step 6 (`feat/cloud-sync` → PR #6):** Supabase Auth, PostgreSQL schema/RLS, idempotent push/pull sync engine.
- **Step 7 (`feat/pilot-polish` → PR #7):** PWA service worker/installability, English + Twi i18n, backup export, end-to-end QA.

---

## 6. Left to the Builder
- Exact directory layout inside `src/`, state management choices, and chart rendering library (must work 100% offline with zero external CDN requests).
- Exact SQLite WASM package (`@sqlite.org/sqlite-wasm` vs `wa-sqlite`) and Web Worker wiring, provided OPFS persistence and fallback behavior are verified across page reloads.
- Test runner setup (Vitest + React Testing Library) and unit tests for balance math, FIFO aging, and sync idempotency.
- Exact UI copy and Twi starter translations.

---

## 7. Amendments (2026-12-21)
These override the sections above where they differ.
- Step 1 includes the service worker and install manifest. The PIN lock and Lock button move to Step 7.
- Step 2 asks for persistent storage (`navigator.storage.persist()`) and tries the `opfs-sahpool` SQLite mode first.
- Backup export moves to Step 3.
- Overpayments are shown as customer credit and carried forward.
- Corrections mark the row as voided with a reason. No reversing entries.
- The app must say that the PIN locks the screen but does not encrypt data.
- Sync uses server-set times to decide what to download.
- Entry forms reject zero amounts.
- Pilot with a few shops after Step 4.
- Before the pilot, ask the Data Protection Commission what Act 843 requires.
