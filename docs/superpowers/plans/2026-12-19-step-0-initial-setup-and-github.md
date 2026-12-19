# Step 0: Project Scaffold & Initial GitHub Repository Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scaffold a clean React + Vite + TypeScript + Tailwind + Vitest web app in `C:\Users\HP\Desktop\creditor-tracking-app`, verify an integer-pesewa currency module via TDD, and push the initial commit to a new GitHub repository on `main`.

**Architecture:** Client-first TypeScript PWA built with Vite, React, and Tailwind CSS. Step 0 establishes the repository baseline, testing setup, Windows-safe npm tooling, and the pure `src/lib/money.ts` module that all future ledger, SQLite, and visualization milestones rely on. Steps 1–7 will each receive their own focused plan and GitHub Pull Request sequentially after Step 0 lands on `main`.

**Tech Stack:** React, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Vitest, Git, GitHub CLI (`gh`).

**Spec:** `docs/superpowers/specs/2026-12-19-creditor-tracking-design.md`

---

## Global Constraints
- Web / Browser PWA target (`React + Vite + TypeScript`) built inside `C:\Users\HP\Desktop\creditor-tracking-app`.
- All monetary values stored as integer minor units (`pesewas`, `100 pesewas = 1 GHS`) — never floating-point math for money.
- On this Windows host, invoke `npm.cmd` and `npx.cmd` instead of `npm`/`npx` (PowerShell script execution policy blocks `npm.ps1`).
- One milestone at a time: Step 0 commits and pushes `main`; Steps 1–7 each ship on a separate feature branch via Pull Request (`gh pr create`).
- Never commit `node_modules/`, `dist/`, `.env*`, or local secrets.

## Review Focus
1. **Floating-point & edge-case currency formatting:** `formatGhs(0)` must return `'GHS 0.00'`, negative balances like `-1250` must format as `'-GHS 12.50'`, and large amounts like `125050` must format with thousands separators (`'GHS 1,250.50'`).
2. **User decimal input parsing:** `parseGhsToPesewas` must handle commas (`"1,250.50"` -> `125050`), whole numbers (`"50"` -> `5000`), single decimal (`"19.9"` -> `1990`), and reject invalid, negative, NaN, or `>2`-decimal inputs (`"10.123"`, `""`, `"abc"`, `"-5"`) by returning `null` without `0.1 + 0.2` float errors.
3. **Git hygiene on initial push:** `.gitignore` must be in place *before* `git add .` so `node_modules/`, `dist/`, and `.env*` never enter Git history.
4. **GitHub CLI authentication:** Before `gh repo create`, check `gh auth status`; if unauthenticated, stop and ask the user to sign in rather than failing halfway through remote creation.
5. **Windows PowerShell `npm.ps1` block:** Every Node script/test/build command uses `npm.cmd` / `npx.cmd`.

---

### Task 1: Initialize Vite + React + TypeScript + Tailwind + Vitest Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.app.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/index.css`
- Create: `.gitignore`
- Create: `README.md`

**Interfaces:**
- Consumes: None
- Produces: Working Vite React TypeScript app with `npm.cmd run dev`, `npm.cmd run build`, and `npm.cmd test` (`vitest run`).

- [ ] **Step 1: Scaffold the Vite React + TypeScript template in a temp subfolder and move template files into repo root (preserving `docs/`)**

Run in `C:\Users\HP\Desktop\creditor-tracking-app`:
```powershell
npm.cmd create vite@latest _tmp_scaffold -- --template react-ts
```
Move contents of `_tmp_scaffold` into `C:\Users\HP\Desktop\creditor-tracking-app` without overwriting `docs/`, then remove `_tmp_scaffold`.

- [ ] **Step 2: Install runtime and test/styling devDependencies**

Run in `C:\Users\HP\Desktop\creditor-tracking-app`:
```powershell
npm.cmd install
npm.cmd install -D tailwindcss @tailwindcss/vite vitest @testing-library/react @testing-library/jest-dom jsdom
```
Expected: `node_modules` installed, `package-lock.json` generated, exit code 0.

- [ ] **Step 3: Configure `vite.config.ts` (Tailwind v4 plugin + Vitest jsdom config) and `package.json` test script**

Update `vite.config.ts` to use `@tailwindcss/vite` alongside `@vitejs/plugin-react`, and add `test: { environment: 'jsdom', globals: true }` (using `vitest/config`'s `defineConfig`).
In `package.json`, add `"test": "vitest run"` and `"test:watch": "vitest"`.
In `src/index.css`, replace starter CSS with `@import "tailwindcss";`.
Update `index.html` `<title>` to `Credit Book — Creditor & Debtor Tracker`.

- [ ] **Step 4: Add `.gitignore` and `README.md`**

Ensure `.gitignore` ignores: `node_modules/`, `dist/`, `.env`, `.env.*`, `!.env.example`, `*.local`, `.DS_Store`, `Thumbs.db`.
Create a concise `README.md` summarizing the app purpose, local dev commands (`npm.cmd run dev`, `npm.cmd test`, `npm.cmd run build`), and link to the design doc and milestone roadmap.

- [ ] **Step 5: Verify starter build and minimal placeholder UI**

Update `src/App.tsx` with a minimal placeholder screen (`Credit Book` heading + `Step 0 scaffold ready`) so `npm.cmd run build` compiles cleanly.
Run: `npm.cmd run build`
Expected: `dist/` built cleanly with 0 TypeScript or Vite errors.

---

### Task 2: Integer-Pesewa Currency Utility (`src/lib/money.ts`)

**Files:**
- Create: `src/lib/money.ts`
- Test: `src/lib/money.test.ts`

**Interfaces:**
- Consumes: None
- Produces:
  - `formatGhs(pesewas: number): string`
  - `parseGhsToPesewas(input: string): number | null`

- [ ] **Step 1: Write the failing unit tests in `src/lib/money.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { formatGhs, parseGhsToPesewas } from './money';

describe('formatGhs', () => {
  it('formats zero pesewas', () => {
    expect(formatGhs(0)).toBe('GHS 0.00');
  });

  it('formats positive pesewas with thousands separator', () => {
    expect(formatGhs(125050)).toBe('GHS 1,250.50');
    expect(formatGhs(5)).toBe('GHS 0.05');
  });

  it('formats negative pesewas cleanly', () => {
    expect(formatGhs(-1250)).toBe('-GHS 12.50');
  });

  it('throws on non-integer pesewas', () => {
    expect(() => formatGhs(12.5)).toThrow();
  });
});

describe('parseGhsToPesewas', () => {
  it('parses valid GHS strings without float drift', () => {
    expect(parseGhsToPesewas('19.99')).toBe(1999);
    expect(parseGhsToPesewas('1,250.50')).toBe(125050);
    expect(parseGhsToPesewas('50')).toBe(5000);
    expect(parseGhsToPesewas('19.9')).toBe(1990);
    expect(parseGhsToPesewas('0.05')).toBe(5);
  });

  it('returns null for invalid, negative, or >2 decimal inputs', () => {
    expect(parseGhsToPesewas('')).toBeNull();
    expect(parseGhsToPesewas('   ')).toBeNull();
    expect(parseGhsToPesewas('abc')).toBeNull();
    expect(parseGhsToPesewas('-5')).toBeNull();
    expect(parseGhsToPesewas('10.123')).toBeNull();
    expect(parseGhsToPesewas('10.1.2')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm.cmd test`
Expected: FAIL because `./money` does not exist yet.

- [ ] **Step 3: Implement `formatGhs` and `parseGhsToPesewas` in `src/lib/money.ts`**

Use pure integer/string splitting (not `parseFloat(x) * 100`) to avoid binary float drift:
- `formatGhs(pesewas: number): string`: throw `Error` if `!Number.isSafeInteger(pesewas)`; split `Math.abs(pesewas)` into whole cedis and 2-digit pesewas, format whole part with `en-US` grouping (`1,250`), prefix `'-GHS '` if negative else `'GHS '`.
- `parseGhsToPesewas(input: string): number | null`: trim and strip commas, match `/^\d+(?:\.\d{1,2})?$/`, split on `.` into `whole` and `frac.padEnd(2, '0')`, return `Number(whole) * 100 + Number(frac)` (verify `Number.isSafeInteger`).

- [ ] **Step 4: Run tests and production build to verify everything passes**

Run: `npm.cmd test`
Expected: All 6 tests in `src/lib/money.test.ts` PASS.
Run: `npm.cmd run build`
Expected: PASS with 0 errors.

---

### Task 3: Initial Git Commit, GitHub Repo Creation & Push to `main`

**Files:**
- Track all repo files (`docs/`, `src/`, `index.html`, `package.json`, `package-lock.json`, `tsconfig*.json`, `vite.config.ts`, `.gitignore`, `README.md`)

**Interfaces:**
- Consumes: Clean build & passing `npm.cmd test` from Tasks 1–2
- Produces: GitHub remote repository `origin` with `main` branch pushed

- [ ] **Step 1: Verify GitHub CLI authentication**

Run: `gh auth status`
Expected: Logged in to `github.com`. (If not logged in, stop and ask the user to run `gh auth login`.)

- [ ] **Step 2: Initialize Git on `main` and inspect untracked files**

Run in `C:\Users\HP\Desktop\creditor-tracking-app`:
```powershell
git init -b main
git status
```
Expected: `node_modules/` and `dist/` are NOT listed in `git status`.

- [ ] **Step 3: Create the initial commit**

```powershell
git add .
git commit -m "chore: initial project scaffold, design spec, and Step 0 plan"
```
Expected: Clean initial commit on `main`.

- [ ] **Step 4: Create the GitHub repository and push `main`**

```powershell
gh repo create creditor-tracking-app --public --source=. --remote=origin --push
```
Expected: Remote `origin` created on GitHub and `main` pushed.

- [ ] **Step 5: Verify remote state**

Run: `git status; git log -1 --oneline; gh repo view --json url`
Expected: Working tree clean on `main`, initial commit visible, GitHub repository URL printed.
