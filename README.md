# Credit Book — Creditor & Debtor Tracker

An offline-first Progressive Web App (PWA) built for small businesses and wholesalers in Ghana to track who owes whom, prioritize collections, send 1-tap WhatsApp reminders & confirmations, export PDF statements, and inspect cash-flow & aging visualizations.

## Tech Stack
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Testing:** Vitest + Testing Library (`jsdom`)
- **Offline Storage (Step 2):** Browser SQLite (WASM/OPFS)
- **Cloud Sync (Step 6):** Supabase (PostgreSQL + Auth + RLS)

## Local Development (Windows PowerShell)
> Note: Use `npm.cmd` in PowerShell if `.ps1` script execution is restricted.

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

## Documentation & Milestone Plan
- Design Specification: `docs/superpowers/specs/2026-12-19-creditor-tracking-design.md`
- Step 0 Plan: `docs/superpowers/plans/2026-12-19-step-0-initial-setup-and-github.md`
- Current progress: Step 1 (app shell, offline support)
