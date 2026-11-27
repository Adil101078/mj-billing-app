# Android App Native Look + Fingerprint Login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Android app (Capacitor) its own native-feeling screens (bottom menu, phone theme, native date pickers and keypads) and fingerprint login, while the website looks and behaves exactly as today.

**Architecture:** First move the bill maths, printed-invoice HTML and settings helpers out of the website pages into shared modules, verified on the website alone. Then, when `Capacitor.isNativePlatform()` is true, `App.tsx` renders a separate app shell and app screens under `src/app/` that reuse the shared modules, hooks and API client. Fingerprint login uses `@capgo/capacitor-native-biometric` plus a small native "phone locked" signal added beside the existing `PrintPlugin`.

**Tech Stack:** React 18, Vite 5, Tailwind + shadcn/ui, wouter, TanStack Query, Capacitor 8.6.3 (Android), Express API (`api/`), Vitest 2 (new, for pure logic only).

**Spec:** `docs/superpowers/specs/2026-11-27-android-native-app-design.md`

## Global Constraints

- The website's look and behaviour must not change; website files may only be refactored to call shared modules (spec "Shared code").
- App code runs only when `Capacitor.isNativePlatform()` is true; website code paths are unchanged otherwise.
- Phase 1 (Tasks 1–3) is completed and verified on the website before any app screen is built.
- No new UI framework (no Ionic/Konsta). Use existing Tailwind, shadcn components, lucide-react icons, `src/components/ui/drawer.tsx` for bottom sheets.
- Capacitor plugins must be 8.x: `@capacitor/app@^8.1.2`, `@capacitor/status-bar@^8.0.4`, `@capgo/capacitor-native-biometric@^8.9.3`.
- Never store the password or tokens for fingerprint login in `localStorage`; only via the biometric plugin's credential storage (Android Keystore).
- Touch targets at least 48dp (`min-h-12` / `h-12`).
- Machine limits: run only ONE heavy command at a time (`tsc`, `vite build`, `npm install`, Gradle, `npm run apk`); never in parallel or in the background alongside each other. `npx vitest run <single file>` is fine.
- Commits: no Claude/AI attribution lines in commit messages. Work on branch `feature/android-native-app`; do not push unless the owner asks.
- There is no UI test suite: UI tasks are verified by `tsc`, a build, and on the owner's phone via `adb` (`C:/Users/adil1/platform-tools/adb.exe`, package `com.mjjewellers.billing`). The owner may be using the phone; do not leave apps open or change phone settings.
- Build the APK with: `npm run apk` (needs `JAVA_HOME` = `C:/Users/adil1/android-dev/jdk-21*`). Install with `adb install -r --user 0 android/app/build/outputs/apk/release/app-release.apk`.

## Review Focus

1. **Totals parity:** a bill typed in the app must save the same totals as the same bill on the website (GST, discount, old gold, round-off). Owned by Task 1's tests and Task 8 using only `calculateInvoiceTotals`.
2. **Total received above total or negative:** `PUT /invoices/:id/cash-received` with `-1` or `total + 1` must return 400, never save. Task 4 tests.
3. **Fingerprint after password changed elsewhere:** stored credentials that fail login must be deleted and the password form shown, not loop or lock the user out. Task 11 test on `resolveBiometricLoginResult`.
4. **Phone locked vs app switched:** switching apps must not prompt; locking the phone must. Task 11 test on `shouldRequireUnlock`.
5. **Empty/partial number fields:** clearing a decimal field while typing must not produce `NaN` in totals (treat as 0). Task 1 test `parseDecimalInput("")`.

---

## File Structure

Shared (phase 1):
- `src/lib/invoice/calculations.ts`: item and bill maths, draft validation, create payload.
- `src/lib/invoice/print-html.ts`: `buildInvoicePrintHtml(invoice, settings)`.
- `src/lib/settings/settings-form.ts`: settings defaults, logo reading, product type list helpers.
- `src/lib/invoice/__tests__/calculations.test.ts`, `print-html.test.ts`, `src/lib/settings/__tests__/settings-form.test.ts`.

API:
- `api/services/invoicePayments.ts`: `applyCashReceivedTotal()` (pure).
- `api/controllers/invoiceController.ts`: `setCashReceivedTotal` handler.
- `api/routes/invoiceRoutes.ts`: `router.put('/:id/cash-received', setCashReceivedTotal)`.
- `api/services/__tests__/invoicePayments.test.ts`.

App (Android only):
- `src/lib/platform.ts`: `isNativeApp()`.
- `src/app/AppRoot.tsx`: app-only root (auth gate, lock gate, shell, router).
- `src/app/routes.ts`: route paths and tab helpers.
- `src/app/shell/AppShell.tsx`, `TitleBar.tsx`, `BottomNav.tsx`, `useSystemTheme.ts`, `useAndroidBackButton.ts`, `useSystemBars.ts`.
- `src/app/components/`: `BottomSheet.tsx`, `PullToRefresh.tsx`, `ListRow.tsx`, `NativeDateInput.tsx`, `Fab.tsx`, `ConfirmSheet.tsx`, `number-input.ts`.
- `src/app/screens/`: `HomeScreen.tsx`, `InvoicesScreen.tsx`, `InvoiceScreen.tsx`, `NewInvoiceScreen.tsx` (+ `new-invoice/ItemSheet.tsx`, `AdjustmentsSheet.tsx`, `CustomerPickerScreen.tsx`, `TotalBar.tsx`), `CustomersScreen.tsx`, `CustomerScreen.tsx`, `SettingsScreen.tsx` (+ `settings/ShopDetailsScreen.tsx`, `TaxRatesScreen.tsx`, `ProductTypesScreen.tsx`), `LoginScreen.tsx`, `LockScreen.tsx`.
- `src/app/auth/biometric.ts`, `src/app/auth/lock-state.ts`, `src/app/auth/useAppLock.ts`.
- `android/app/src/main/java/com/mjjewellers/billing/DeviceLockPlugin.java`, register in `MainActivity.java`.

---

### Task 1: Vitest + shared bill maths (website uses it)

**Files:**
- Modify: `package.json` (devDependency `vitest@^2.1.9`, script `"test": "vitest run"`)
- Create: `vitest.config.ts` (node environment, `@` alias → `src`, include `src/**/__tests__/**/*.test.ts` and `api/**/__tests__/**/*.test.ts`)
- Create: `src/lib/invoice/calculations.ts`
- Test: `src/lib/invoice/__tests__/calculations.test.ts`
- Modify: `src/pages/create-invoice.tsx:56-70,130-222,273-349` (use shared types/functions; markup unchanged)

**Interfaces:**
- Produces:
  - `interface InvoiceItemDraft { id: string; description: string; hsnCode: string; itemType: string; pcs: number; grossWeight: number; lessWeight: number; netWeight: number; ratePerTenGram: number; metalAmount: number; labourChargeRate: number; labourChargeAmount: number; amount: number }`
  - `interface ProductType { name: string; ratePerTenGram: number; hsnCode?: string }`
  - `newItemDraft(id?: string): InvoiceItemDraft` (pcs 1, all numbers 0, strings "")
  - `applyItemChange(item: InvoiceItemDraft, field: keyof InvoiceItemDraft, value: string | number, productTypes: ProductType[]): InvoiceItemDraft` (same rules as today's `updateItem`: itemType fills rate + HSN; net = gross − less; metal = net/10 × rate; labour = labourRate × net; amount = metal + labour)
  - `interface BillInputs { cgstRate: number; sgstRate: number; discount: number; oldGoldAmount: number; cashReceived: number }`
  - `interface BillTotals { subtotal; cgst; sgst; taxAmount; totalBeforeOldGold; oldGoldAmount; totalAfterOldGold; roundOff; total; cashReceived; balance; cgstRate; sgstRate }` (all `number`, same meaning as today's `calculateTotals`)
  - `calculateInvoiceTotals(items: InvoiceItemDraft[], inputs: BillInputs): BillTotals`
  - `validateInvoiceDraft(customerId: string, items: InvoiceItemDraft[]): string | null` (returns today's exact error texts: "Please select a customer" / "Please fill in all item details (description, type, and gross weight required)")
  - `type CreateInvoicePayload` (exported): exactly the fields of today's `createInvoice.mutateAsync` argument at `create-invoice.tsx:302-334`; `items` are `InvoiceItemDraft` without `id`; `invoiceDate: Date`, `dueDate: Date`
  - `buildCreateInvoicePayload(args: { customerId: string; items: InvoiceItemDraft[]; totals: BillTotals; discount: number; oldGoldWeight: number; oldGoldAmount: number; cashReceived: number; invoiceDate: Date; now?: Date }): CreateInvoicePayload` (`dueDate = now + 30 days`)
  - `parseDecimalInput(raw: string): number` (`parseFloat(raw) || 0`)

- [ ] **Step 1: Install Vitest (only heavy command running)**

Run: `npm install -D vitest@^2.1.9`
Expected: `added N packages`; `package.json` has `vitest` and script `"test": "vitest run"`.

- [ ] **Step 2: Write the failing tests**

```ts
// src/lib/invoice/__tests__/calculations.test.ts
import { describe, it, expect } from "vitest";
import { newItemDraft, applyItemChange, calculateInvoiceTotals, validateInvoiceDraft,
  buildCreateInvoicePayload, parseDecimalInput } from "../calculations";

const types = [{ name: "Gold 22K", ratePerTenGram: 129750, hsnCode: "7113" }];

function ring() {
  let item = newItemDraft("1");
  item = applyItemChange(item, "description", "Gold ring", types);
  item = applyItemChange(item, "itemType", "Gold 22K", types);
  item = applyItemChange(item, "grossWeight", 10.5, types);
  item = applyItemChange(item, "lessWeight", 0.25, types);
  return applyItemChange(item, "labourChargeRate", 500, types);
}

describe("applyItemChange", () => {
  it("fills rate and HSN from the type and computes amounts", () => {
    const item = ring();
    expect(item.ratePerTenGram).toBe(129750);
    expect(item.hsnCode).toBe("7113");
    expect(item.netWeight).toBeCloseTo(10.25, 10);
    expect(item.metalAmount).toBeCloseTo(132993.75, 6);
    expect(item.labourChargeAmount).toBeCloseTo(5125, 6);
    expect(item.amount).toBeCloseTo(138118.75, 6);
  });
});

describe("calculateInvoiceTotals", () => {
  it("matches the website maths for GST, discount, old gold and round-off", () => {
    const t = calculateInvoiceTotals([ring()], { cgstRate: 1.5, sgstRate: 1.5, discount: 100, oldGoldAmount: 2000, cashReceived: 50000 });
    expect(t.subtotal).toBeCloseTo(138118.75, 6);
    expect(t.cgst).toBeCloseTo(2071.78125, 6);
    expect(t.taxAmount).toBeCloseTo(4143.5625, 6);
    expect(t.totalBeforeOldGold).toBeCloseTo(142162.3125, 6);
    expect(t.totalAfterOldGold).toBeCloseTo(140162.3125, 6);
    expect(t.roundOff).toBeCloseTo(-0.3125, 6);
    expect(t.total).toBe(140162);
    expect(t.balance).toBe(90162);
  });
  it("treats an empty bill as zero", () => {
    const t = calculateInvoiceTotals([newItemDraft("1")], { cgstRate: 1.5, sgstRate: 1.5, discount: 0, oldGoldAmount: 0, cashReceived: 0 });
    expect(t.total).toBe(0);
    expect(t.balance).toBe(0);
  });
});

describe("validateInvoiceDraft", () => {
  it("requires a customer", () => expect(validateInvoiceDraft("", [ring()])).toBe("Please select a customer"));
  it("requires description, type and gross weight", () =>
    expect(validateInvoiceDraft("c1", [newItemDraft("1")])).toBe("Please fill in all item details (description, type, and gross weight required)"));
  it("accepts a complete bill", () => expect(validateInvoiceDraft("c1", [ring()])).toBeNull());
});

describe("buildCreateInvoicePayload", () => {
  it("builds the same payload the website sends", () => {
    const items = [ring()];
    const totals = calculateInvoiceTotals(items, { cgstRate: 1.5, sgstRate: 1.5, discount: 100, oldGoldAmount: 2000, cashReceived: 50000 });
    const now = new Date("2026-11-27T10:00:00Z");
    const p = buildCreateInvoicePayload({ customerId: "c1", items, totals, discount: 100, oldGoldWeight: 1.2, oldGoldAmount: 2000, cashReceived: 50000, invoiceDate: now, now });
    expect(p.taxRate).toBe(3);
    expect(p.total).toBe(140162);
    expect(p.balanceAmount).toBe(90162);
    expect(p.items[0]).not.toHaveProperty("id");
    expect(p.dueDate.toISOString()).toBe("2026-12-27T10:00:00.000Z");
  });
});

describe("parseDecimalInput", () => {
  it("returns 0 for empty or partial input", () => {
    expect(parseDecimalInput("")).toBe(0);
    expect(parseDecimalInput(".")).toBe(0);
    expect(parseDecimalInput("10.250")).toBe(10.25);
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npx vitest run src/lib/invoice/__tests__/calculations.test.ts`
Expected: FAIL, cannot resolve `../calculations`.

- [ ] **Step 4: Implement `src/lib/invoice/calculations.ts`** with the Interfaces above, moving the formulas from `create-invoice.tsx` unchanged.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run src/lib/invoice/__tests__/calculations.test.ts`
Expected: all PASS.

- [ ] **Step 6: Switch `src/pages/create-invoice.tsx` to the shared module**: `InvoiceItem` → `InvoiceItemDraft`; `addItem` uses `newItemDraft(Date.now().toString())`; `updateItem` uses `applyItemChange`; `calculateTotals` → `calculateInvoiceTotals(items, { cgstRate: settings?.cgstRate || 0, sgstRate: settings?.sgstRate || 0, discount, oldGoldAmount, cashReceived })`; save uses `validateInvoiceDraft` + `buildCreateInvoicePayload`. No JSX changes.

- [ ] **Step 7: Type-check (only heavy command running)**

Run: `npx tsc --noEmit -p .`
Expected: exit 0.

- [ ] **Step 8: Commit**

```bash
git switch -c feature/android-native-app
git add docs/superpowers package.json package-lock.json vitest.config.ts src/lib/invoice src/pages/create-invoice.tsx
git commit -m "refactor: move invoice calculations into a shared module"
```

### Task 2: Shared printed-invoice HTML (website uses it)

**Files:**
- Create: `src/lib/invoice/print-html.ts`
- Test: `src/lib/invoice/__tests__/print-html.test.ts`
- Modify: `src/pages/invoices.tsx:153-660` (`handlePrintInvoice` becomes `if (!settings) return; printHtmlDocument(buildInvoicePrintHtml(invoice, settings), \`Invoice ${invoice.invoiceNumber}\`)`)

**Interfaces:**
- Produces: `buildInvoicePrintHtml(invoice: any, settings: any): string`. The template string and its helpers (`formatDate` DD/MM/YYYY, `formatCurrency` → `toFixed(2)`) move **verbatim**.

- [ ] **Step 1: Move the code verbatim** from `handlePrintInvoice` (everything that builds `html`) into `buildInvoicePrintHtml`, and replace the inline code with the call above.

- [ ] **Step 2: Prove it was a pure move**

Run: `git diff --color-moved=plain --stat src/pages/invoices.tsx src/lib/invoice/print-html.ts` and `git diff --color-moved=zebra src/pages/invoices.tsx`
Expected: the template block shows as moved, not edited; only the function wrapper and call differ.

- [ ] **Step 3: Write tests pinning key content**

```ts
// src/lib/invoice/__tests__/print-html.test.ts
import { describe, it, expect } from "vitest";
import { buildInvoicePrintHtml } from "../print-html";

const settings = { shopName: "M J Jewellers", address: "Main Road", phone: "9999999999", gstNumber: "23ABCDE1234F1Z5", logo: "", cgstRate: 1.5, sgstRate: 1.5 };
const invoice = {
  invoiceNumber: "MJ2026-0001", invoiceDate: "2026-11-27T10:00:00.000Z", customerName: "Ramesh Kumar",
  items: [{ description: "Gold ring", hsnCode: "7113", itemType: "Gold 22K", pcs: 1, grossWeight: 10.5, lessWeight: 0.25,
    netWeight: 10.25, ratePerTenGram: 129750, metalAmount: 132993.75, labourChargeRate: 500, labourChargeAmount: 5125, amount: 138118.75 }],
  subtotal: 138118.75, cgstRate: 1.5, sgstRate: 1.5, cgstAmount: 2071.78, sgstAmount: 2071.78, discount: 100,
  oldGoldWeight: 1.2, oldGoldAmount: 2000, roundOff: -0.31, total: 140162, cashReceived: 50000, balanceAmount: 90162,
};

describe("buildInvoicePrintHtml", () => {
  const html = buildInvoicePrintHtml(invoice, settings);
  it("is a full A5 document titled with the invoice number", () => {
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("<title>Invoice MJ2026-0001</title>");
    expect(html).toContain("size: A5 portrait");
  });
  it("prints the date as DD/MM/YYYY and money with 2 decimals", () => {
    expect(html).toContain("27/11/2026");
    expect(html).toContain("138118.75");
    expect(html).toContain("90162.00");
  });
  it("uses the default Hindi note when the invoice has none", () =>
    expect(html).toContain("नोट - टूटने-फूटने की कोई गारंटी नहीं है।"));
  it("matches the stored snapshot", () => expect(html).toMatchSnapshot());
});
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run src/lib/invoice/__tests__/print-html.test.ts`
Expected: PASS; snapshot file written under `src/lib/invoice/__tests__/__snapshots__/`.

- [ ] **Step 5: Type-check** — Run: `npx tsc --noEmit -p .` — Expected: exit 0.

- [ ] **Step 6: Commit**

```bash
git add src/lib/invoice src/pages/invoices.tsx
git commit -m "refactor: move printed invoice HTML into a shared module"
```

### Task 3: Shared settings helpers + website verification of phase 1

**Files:**
- Create: `src/lib/settings/settings-form.ts`
- Test: `src/lib/settings/__tests__/settings-form.test.ts`
- Modify: `src/pages/settings.tsx:25-96` (use helpers; markup unchanged)

**Interfaces:**
- Produces:
  - `DEFAULT_SETTINGS_FORM` (exact object at `settings.tsx:25-35`)
  - `MAX_LOGO_BYTES = 2 * 1024 * 1024`; `LOGO_TOO_LARGE_MESSAGE = "Logo size should be less than 2MB"`
  - `readLogoAsDataUrl(file: File): Promise<string>` (rejects with `LOGO_TOO_LARGE_MESSAGE` when `file.size > MAX_LOGO_BYTES`)
  - `addProductType(list: ProductType[]): ProductType[]` (appends `{ name: '', ratePerTenGram: 0, hsnCode: '' }`)
  - `updateProductType(list: ProductType[], index: number, field: 'name' | 'ratePerTenGram' | 'hsnCode', value: string | number): ProductType[]`
  - `removeProductType(list: ProductType[], index: number): ProductType[]`
  (`ProductType` imported from `src/lib/invoice/calculations.ts`)

- [ ] **Step 1: Write the failing tests**

```ts
// src/lib/settings/__tests__/settings-form.test.ts
import { describe, it, expect } from "vitest";
import { addProductType, updateProductType, removeProductType, readLogoAsDataUrl, LOGO_TOO_LARGE_MESSAGE } from "../settings-form";

describe("product type helpers", () => {
  it("adds, updates and removes without mutating", () => {
    const start = [{ name: "Gold 22K", ratePerTenGram: 129750, hsnCode: "7113" }];
    const added = addProductType(start);
    expect(start).toHaveLength(1);
    expect(added[1]).toEqual({ name: "", ratePerTenGram: 0, hsnCode: "" });
    expect(updateProductType(added, 1, "name", "Silver")[1].name).toBe("Silver");
    expect(removeProductType(added, 0)).toEqual([{ name: "", ratePerTenGram: 0, hsnCode: "" }]);
  });
});

describe("readLogoAsDataUrl", () => {
  it("rejects files over 2MB", async () => {
    const big = { size: 2 * 1024 * 1024 + 1 } as File;
    await expect(readLogoAsDataUrl(big)).rejects.toThrow(LOGO_TOO_LARGE_MESSAGE);
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/lib/settings/__tests__/settings-form.test.ts` — Expected: FAIL (module missing).

- [ ] **Step 3: Implement `src/lib/settings/settings-form.ts`** per Interfaces; switch `settings.tsx` handlers to call the helpers (toast text unchanged: on rejection show `LOGO_TOO_LARGE_MESSAGE`).

- [ ] **Step 4: Run all unit tests** — `npm test` — Expected: all PASS.

- [ ] **Step 5: Type-check** — `npx tsc --noEmit -p .` — Expected: exit 0.

- [ ] **Step 6: Website build (only heavy command running)** — `npx vite build` — Expected: `✓ built`, `dist/sw.js` present (web mode keeps the PWA).

- [ ] **Step 7: Manual website check (phase 1 gate).** Run `npm run dev` and `npm run api:dev` (one at a time to start, then leave running), log in, and on the website:
  - create a test invoice with one item (gross 10.5, less 0.25, Gold 22K, labour 500), discount 100, old gold 2000, cash 50000 → bill summary total **₹1,40,162**, balance **₹90,162** (same as before the refactor);
  - print that invoice → the print preview looks as before;
  - Settings: add then remove a product type, save → no change in behaviour.
  Delete the test invoice afterwards. Stop both dev servers.

- [ ] **Step 8: Commit**

```bash
git add src/lib/settings src/pages/settings.tsx
git commit -m "refactor: move settings form helpers into a shared module"
```

### Task 4: API — set the total received

**Files:**
- Create: `api/services/invoicePayments.ts`
- Test: `api/services/__tests__/invoicePayments.test.ts`
- Modify: `api/controllers/invoiceController.ts` (add `setCashReceivedTotal` next to `updateCashReceived`), `api/routes/invoiceRoutes.ts:23` (add `router.put('/:id/cash-received', setCashReceivedTotal);`)
- Modify: `src/lib/api.ts` (`invoiceAPI.setCashReceivedTotal`), `src/lib/hooks/useInvoices.ts` (`useSetCashReceivedTotal`)

**Interfaces:**
- Produces:
  - `applyCashReceivedTotal(invoice: { total: number; status: string }, value: unknown, now?: Date): { error: string } | { cashReceived: number; balanceAmount: number; status: string; paidAt?: Date }`
    - error texts: `"Total received is required"` (undefined/null/empty), `"Total received must be a number"` (NaN), `"Total received can't be negative"`, `"Total received can't be more than the invoice total"`, `"Can't change payments on a cancelled invoice"`
    - status rule (same as PATCH): balance ≤ 0 → `"paid"` with `paidAt = now`; balance > 0 and status was `"paid"` → `"unpaid"`; otherwise unchanged.
  - Route: `PUT /api/invoices/:id/cash-received` body `{ cashReceived: number }` → `{ message, invoice }`; 400 `{ message }` on error; 404 if not found.
  - `invoiceAPI.setCashReceivedTotal(id: string, cashReceived: number): Promise<any>`
  - `useSetCashReceivedTotal()` mutation `({ id, cashReceived })`, invalidating `['invoices']`, `['invoice']`, `['dashboard']` like `useUpdateCashReceived`.

- [ ] **Step 1: Write the failing tests**

```ts
// api/services/__tests__/invoicePayments.test.ts
import { describe, it, expect } from "vitest";
import { applyCashReceivedTotal } from "../invoicePayments";

const now = new Date("2026-11-27T10:00:00Z");
const inv = (status = "unpaid") => ({ total: 48200, status });

describe("applyCashReceivedTotal", () => {
  it("sets the total and recalculates the balance", () =>
    expect(applyCashReceivedTotal(inv(), 46200, now)).toEqual({ cashReceived: 46200, balanceAmount: 2000, status: "unpaid" }));
  it("marks paid when fully received", () =>
    expect(applyCashReceivedTotal(inv(), 48200, now)).toEqual({ cashReceived: 48200, balanceAmount: 0, status: "paid", paidAt: now }));
  it("moves a paid invoice back to unpaid when corrected down", () =>
    expect(applyCashReceivedTotal(inv("paid"), 40000, now)).toMatchObject({ status: "unpaid", balanceAmount: 8200 }));
  it("accepts numeric strings", () => expect(applyCashReceivedTotal(inv(), "100", now)).toMatchObject({ cashReceived: 100 }));
  it("rejects missing, NaN, negative, above total and cancelled", () => {
    expect(applyCashReceivedTotal(inv(), undefined, now)).toEqual({ error: "Total received is required" });
    expect(applyCashReceivedTotal(inv(), "abc", now)).toEqual({ error: "Total received must be a number" });
    expect(applyCashReceivedTotal(inv(), -1, now)).toEqual({ error: "Total received can't be negative" });
    expect(applyCashReceivedTotal(inv(), 48201, now)).toEqual({ error: "Total received can't be more than the invoice total" });
    expect(applyCashReceivedTotal(inv("cancelled"), 100, now)).toEqual({ error: "Can't change payments on a cancelled invoice" });
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run api/services/__tests__/invoicePayments.test.ts` — Expected: FAIL (module missing).

- [ ] **Step 3: Implement `applyCashReceivedTotal`**, then `setCashReceivedTotal` controller (find invoice → 404; apply → 400 on `error`; assign fields; `invoice.save()`; `res.json({ message: "Total received updated", invoice })`; 500 on exception like the neighbours), the route, the client method and the hook.

- [ ] **Step 4: Run tests** — `npx vitest run api/services/__tests__/invoicePayments.test.ts` — Expected: PASS.

- [ ] **Step 5: Type-check API then frontend (one at a time)** — `cd api && npx tsc --noEmit -p .` then `npx tsc --noEmit -p .` — Expected: both exit 0.

- [ ] **Step 6: Live check against a local API** (start `npm run api:dev`): with a valid token, `curl -X PUT .../api/invoices/<testId>/cash-received -d '{"cashReceived":-1}'` → 400 `Total received can't be negative`; a valid value → 200 and the invoice's balance updates; `PATCH` with `{"cashReceived":100}` still **adds** 100. Stop the API.

- [ ] **Step 7: Commit**

```bash
git add api/services api/controllers/invoiceController.ts api/routes/invoiceRoutes.ts src/lib/api.ts src/lib/hooks/useInvoices.ts
git commit -m "feat(api): add route to set an invoice's total received"
```

### Task 5: App shell, routing, theme, Back button, system bars

**Files:**
- Modify: `package.json` (`@capacitor/app@^8.1.2`, `@capacitor/status-bar@^8.0.4`)
- Create: `src/lib/platform.ts`, `src/app/AppRoot.tsx`, `src/app/routes.ts`, `src/app/shell/{AppShell,TitleBar,BottomNav}.tsx`, `src/app/shell/{useSystemTheme,useAndroidBackButton,useSystemBars}.ts`, `src/app/components/{BottomSheet,ListRow,Fab,ConfirmSheet,PullToRefresh,NativeDateInput}.tsx`, `src/app/components/number-input.ts`
- Test: `src/app/__tests__/routes.test.ts`, `src/app/components/__tests__/number-input.test.ts`
- Modify: `src/App.tsx` (`if (isNativeApp()) return <AppRoot />` inside the providers; website branch untouched)
- Modify: `index.html` viewport meta → add `viewport-fit=cover` (needed for safe-area insets; harmless on web)

**Interfaces:**
- Produces:
  - `isNativeApp(): boolean` (`Capacitor.isNativePlatform()`)
  - `APP_ROUTES = { home: "/", invoices: "/invoices", invoice: "/invoices/:id", newInvoice: "/new", customers: "/customers", customerNew: "/customers/new", customer: "/customers/:id", settings: "/settings", settingsShop: "/settings/shop", settingsTax: "/settings/tax", settingsProducts: "/settings/products", login: "/login" } as const`
  - `type TabId = "home" | "invoices" | "new" | "customers" | "settings"`
  - `tabForPath(path: string): TabId | null` (`/`→home, `/invoices`→invoices, `/customers`→customers, `/settings`→settings; sub-paths and `/new` → null)
  - `showsBottomNav(path: string): boolean` (true only for the four top-level tab paths)
  - `<AppShell title: string; back?: boolean; actions?: ReactNode; children>`: title bar + content + bottom nav (when `showsBottomNav`), safe-area padding via `env(safe-area-inset-*)`.
  - `<BottomSheet open onOpenChange title children footer?>` wrapping `drawer.tsx`.
  - `<ConfirmSheet open title message confirmLabel destructive? onConfirm onOpenChange>`.
  - `<PullToRefresh onRefresh: () => Promise<unknown> children>`.
  - `<NativeDateInput value: Date | null onChange: (d: Date) => void label max?: Date>` rendering `<input type="date">` (value `YYYY-MM-DD` in local time; shows `27 Nov 2026` via `toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })`).
  - `number-input.ts`: `decimalInputProps`, `digitsInputProps`, `phoneInputProps` objects (`inputMode` "decimal" / "numeric" with `pattern="[0-9]*"` / "tel") and `toDateInputValue(d: Date): string`, `fromDateInputValue(s: string): Date | null`.
  - `useSystemTheme()`: toggles `document.documentElement.classList` `dark` from `matchMedia("(prefers-color-scheme: dark)")`, live; ignores `localStorage.theme`.
  - `useAndroidBackButton()`: `App.addListener("backButton")` → `history.back()` when not on `/`, `App.exitApp()` on `/`; sheets close first (sheets register via a small context or check `document.querySelector('[data-vaul-drawer][data-state=open]')`, builder's choice).
  - `useSystemBars(isDark)`: `StatusBar.setStyle` + background colour from the theme's `--background`.

- [ ] **Step 1: Install plugins (only heavy command)** — `npm install @capacitor/app@^8.1.2 @capacitor/status-bar@^8.0.4` — Expected: added.

- [ ] **Step 2: Write the failing tests**

```ts
// src/app/__tests__/routes.test.ts
import { describe, it, expect } from "vitest";
import { tabForPath, showsBottomNav } from "../routes";
describe("routes", () => {
  it("maps tab paths", () => {
    expect(tabForPath("/")).toBe("home");
    expect(tabForPath("/invoices")).toBe("invoices");
    expect(tabForPath("/invoices/abc")).toBeNull();
    expect(tabForPath("/new")).toBeNull();
  });
  it("shows the bottom menu only on top-level tabs", () => {
    expect(showsBottomNav("/customers")).toBe(true);
    expect(showsBottomNav("/settings/tax")).toBe(false);
    expect(showsBottomNav("/new")).toBe(false);
  });
});
```

```ts
// src/app/components/__tests__/number-input.test.ts
import { describe, it, expect } from "vitest";
import { toDateInputValue, fromDateInputValue, decimalInputProps, digitsInputProps } from "../number-input";
describe("number-input", () => {
  it("formats dates for <input type=date> in local time", () =>
    expect(toDateInputValue(new Date(2026, 10, 7))).toBe("2026-11-07"));
  it("parses date input values as local dates", () => {
    expect(fromDateInputValue("2026-11-07")?.getDate()).toBe(7);
    expect(fromDateInputValue("")).toBeNull();
  });
  it("uses the right keypads", () => {
    expect(decimalInputProps.inputMode).toBe("decimal");
    expect(digitsInputProps.inputMode).toBe("numeric");
    expect(digitsInputProps.pattern).toBe("[0-9]*");
  });
});
```

- [ ] **Step 3: Run to verify failure** — `npx vitest run src/app` — Expected: FAIL (modules missing).

- [ ] **Step 4: Implement** the Interfaces. `AppRoot` renders: not authenticated → `LoginScreen` placeholder (real one in Task 10); otherwise `AppShell` + wouter `Switch` over `APP_ROUTES` with placeholder screens titled Home/Invoices/New invoice/Customers/Settings. Bottom nav items: Home (`Home` icon) · Invoices (`FileText`) · New (`Plus`, accent circle) · Customers (`Users`) · Settings (`Settings`); active tab in primary gold. Toaster positioned bottom, above the nav, in the app only.

- [ ] **Step 5: Run tests** — `npx vitest run src/app` — Expected: PASS.

- [ ] **Step 6: Type-check** — `npx tsc --noEmit -p .` — Expected: exit 0.

- [ ] **Step 7: Build APK and check on the phone (one heavy command at a time)** — `npm run apk`, install. Check: bottom menu switches screens; Back goes back, exits on Home; title bar and nav not under the status/navigation bars; switch the phone to dark mode → app turns dark live; website (`npx vite build` + `npm run preview`) still shows the sidebar layout.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json index.html src/App.tsx src/lib/platform.ts src/app android
git commit -m "feat(app): add Android app shell with bottom menu, theme and back button"
```

### Task 6: Home screen

**Files:**
- Create: `src/app/screens/HomeScreen.tsx`, `src/app/screens/home/{RatesSection,SalesSection,PeriodSheet}.tsx`
- Reuse: `useMarketRates`, `useMcxRates`, `useMarketRateDailyRanges`, `useDashboardStats`, `useCustomers`, `RateHistoryCard` (`src/components/rate-history-card.tsx`) for the history section.

**Interfaces:**
- Consumes: `AppShell`, `PullToRefresh`, `BottomSheet`, `NativeDateInput` (Task 5); existing hooks above. Dashboard period params built exactly like `usePeriod` in `src/pages/dashboard.tsx:90-145` — extract `buildPeriod(preset, custom)` from there into `src/lib/dashboard-period.ts` and use it in both (website behaviour unchanged).
- Produces: `buildPeriod(preset: "today" | "7d" | "30d" | "custom", custom?: { from: Date; to: Date }): Period` (same fields as today's `usePeriod` return).

- [ ] **Step 1: Write the failing test** for the extracted helper

```ts
// src/lib/__tests__/dashboard-period.test.ts
import { describe, it, expect, vi } from "vitest";
import { buildPeriod } from "../dashboard-period";
describe("buildPeriod", () => {
  it("today covers one day and charts the last 7", () => {
    vi.setSystemTime(new Date(2026, 10, 27, 15, 0));
    const p = buildPeriod("today");
    expect(p.days).toBe(1);
    expect(p.groupBy).toBe("day");
    expect(p.salesLabel).toBe("Sales today");
    expect(p.params.from).toBe(new Date(2026, 10, 27).toISOString());
    vi.useRealTimers();
  });
  it("long custom ranges group by month", () => {
    const p = buildPeriod("custom", { from: new Date(2026, 0, 1), to: new Date(2026, 5, 30) });
    expect(p.groupBy).toBe("month");
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/lib/__tests__/dashboard-period.test.ts` — Expected: FAIL.

- [ ] **Step 3: Extract `buildPeriod`** into `src/lib/dashboard-period.ts`; `dashboard.tsx` `usePeriod` becomes `useMemo(() => buildPeriod(preset, custom...), deps)`. Run the test → PASS.

- [ ] **Step 4: Build `HomeScreen`** in the spec order:
  1. Rates: 2×2 tiles (name chip, price, arrow) from `useMarketRates`; tap → `BottomSheet` with sparkline, high/low, note, "Set at"; MCX strip from `useMcxRates` (name, price, change). Hide each source on error, as on the website.
  2. Sales: headline for the period (default Today), bills count, % vs previous; the period label opens `PeriodSheet` (Today / 7 days / 30 days / Custom with two `NativeDateInput`s, From/To, To ≥ From).
  3. Figure cards (Invoices, Cash collected, Outstanding, Customers), sales chart (recharts, as the website), latest invoices (tap → `/invoices/:id`), `RateHistoryCard`.
  - No greeting, no New invoice button. `PullToRefresh` refetches all queries on the screen.

- [ ] **Step 5: Type-check** — `npx tsc --noEmit -p .` — Expected: exit 0.

- [ ] **Step 6: APK on phone** — rates first, then today's sales; tapping a tile opens its sheet; period sheet changes the figures; custom range uses the Android calendar; pull to refresh works; light and dark both readable.

- [ ] **Step 7: Commit**

```bash
git add src/lib/dashboard-period.ts src/lib/__tests__ src/pages/dashboard.tsx src/app/screens
git commit -m "feat(app): home screen with rates first and today's sales"
```

### Task 7: Invoices list and invoice screen

**Files:**
- Create: `src/app/screens/InvoicesScreen.tsx`, `src/app/screens/InvoiceScreen.tsx`, `src/app/screens/invoice/PaymentSection.tsx`, `src/app/screens/invoice/status.ts` (pure helpers, no React)
- Test: `src/app/screens/invoice/__tests__/status.test.ts`

**Interfaces:**
- Consumes: `useInvoices({ status?, search?, page, limit })`, `useInvoice(id)`, `useSetCashReceivedTotal` (Task 4), `useUpdateInvoiceStatus`, `useDeleteInvoice`, `useSettings`, `buildInvoicePrintHtml` (Task 2), `printHtmlDocument` (`src/lib/print.ts`), `ConfirmSheet`, `decimalInputProps`.
- Produces (in `status.ts`): `invoiceStatusLabel(inv: { status: string; balanceAmount?: number }): { text: string; tone: "paid" | "due" | "muted" }` → cancelled: `"Cancelled"`/muted; balance > 0: `"₹<en-IN amount> due"`/due; else `"Paid"`/paid. `filterToStatusParam(filter: "all" | "due" | "paid"): string | undefined` → all: undefined, due: "unpaid", paid: "paid".

- [ ] **Step 1: Write the failing test**

```ts
// src/app/screens/invoice/__tests__/status.test.ts
import { describe, it, expect } from "vitest";
import { invoiceStatusLabel, filterToStatusParam } from "../status";
describe("invoice list helpers", () => {
  it("labels status", () => {
    expect(invoiceStatusLabel({ status: "paid", balanceAmount: 0 })).toEqual({ text: "Paid", tone: "paid" });
    expect(invoiceStatusLabel({ status: "unpaid", balanceAmount: 2000 })).toEqual({ text: "₹2,000 due", tone: "due" });
    expect(invoiceStatusLabel({ status: "cancelled", balanceAmount: 5 })).toEqual({ text: "Cancelled", tone: "muted" });
  });
  it("maps filter chips to the API status param", () => {
    expect(filterToStatusParam("all")).toBeUndefined();
    expect(filterToStatusParam("due")).toBe("unpaid");
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/app/screens/invoice` — Expected: FAIL.

- [ ] **Step 3: Implement**:
  - **List**: filter chips All / Due / Paid; search action in the title bar (debounced, `search` param); rows: number + total, customer + date + status label; infinite "load more" by page; pull to refresh; tap → `/invoices/:id`.
  - **Invoice screen** (back arrow; Print action → `printHtmlDocument(buildInvoicePrintHtml(invoice, settings), \`Invoice ${invoice.invoiceNumber}\`)`; ⋮ → Delete with `ConfirmSheet`, then back to list): customer, items, GST breakdown, total.
  - **PaymentSection**: "Total received" input **pre-filled** with `invoice.cashReceived` (decimal keypad), live "Balance due" = total − value, Save → `useSetCashReceivedTotal`; API error text shown inline; Mark as paid / unpaid → `useUpdateInvoiceStatus`. Hidden for cancelled invoices.

- [ ] **Step 4: Run tests** — `npx vitest run src/app/screens/invoice` — PASS. **Type-check** — `npx tsc --noEmit -p .` — exit 0.

- [ ] **Step 5: APK on phone** (API with Task 4 running/deployed): list filters and search; open an invoice; correct total received (e.g. 46200 → 48200 marks paid); entering more than total shows the API message; print opens Android print (A5); delete asks first.

- [ ] **Step 6: Commit**

```bash
git add src/app/screens
git commit -m "feat(app): invoices list and invoice screen with payment correction"
```

### Task 8: New invoice flow

**Files:**
- Create: `src/app/screens/NewInvoiceScreen.tsx`, `src/app/screens/new-invoice/{CustomerPickerScreen,ItemSheet,AdjustmentsSheet,TotalBar,NewCustomerSheet}.tsx`, `src/app/screens/new-invoice/useInvoiceDraft.ts`
- Test: `src/app/screens/new-invoice/__tests__/draft.test.ts`

**Interfaces:**
- Consumes: everything from Task 1 (`newItemDraft`, `applyItemChange`, `calculateInvoiceTotals`, `validateInvoiceDraft`, `buildCreateInvoicePayload`, `parseDecimalInput`); `useCustomers`, `useCreateCustomer`, `useCreateInvoice`, `useSettings`; `NativeDateInput`, `BottomSheet`, `ConfirmSheet`, keypad props.
- Produces: `useInvoiceDraft(productTypes, rates)` hook returning `{ customerId, setCustomerId, invoiceDate, setInvoiceDate, items, upsertItem(item), removeItem(id), adjustments: { discount, oldGoldWeight, oldGoldAmount, cashReceived }, setAdjustments, totals, isDirty, validate(): string | null, buildPayload(): CreateInvoicePayload }`. Pure reducer `draftReducer(state, action)` exported for test.

- [ ] **Step 1: Write the failing test**

```ts
// src/app/screens/new-invoice/__tests__/draft.test.ts
import { describe, it, expect } from "vitest";
import { draftReducer, initialDraft } from "../useInvoiceDraft";
import { newItemDraft } from "@/lib/invoice/calculations";
describe("draftReducer", () => {
  it("starts empty and not dirty", () => {
    expect(initialDraft().items).toHaveLength(0);
    expect(initialDraft().isDirty).toBe(false);
  });
  it("adds, replaces and removes items by id and marks dirty", () => {
    const a = { ...newItemDraft("a"), description: "Ring" };
    let s = draftReducer(initialDraft(), { type: "upsertItem", item: a });
    s = draftReducer(s, { type: "upsertItem", item: { ...a, description: "Chain" } });
    expect(s.items.map((i) => i.description)).toEqual(["Chain"]);
    expect(s.isDirty).toBe(true);
    s = draftReducer(s, { type: "removeItem", id: "a" });
    expect(s.items).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/app/screens/new-invoice` — FAIL.

- [ ] **Step 3: Implement** per spec: full screen, back arrow, no bottom menu; Customer row → `CustomerPickerScreen` (search list, "＋ New customer" → `NewCustomerSheet` with name, phone `phoneInputProps`, email, address, GST; same quick-add payload as `create-invoice.tsx:235-247`); Date row → `NativeDateInput`; Items as compact rows + "＋ Add item" → `ItemSheet` (all item fields; type select fills rate/HSN via `applyItemChange`; decimal keypads for weights/rates/labour, digits for pieces; Delete in sheet); Adjustments row → `AdjustmentsSheet` (discount, old gold weight/value, cash received; decimal keypads); `TotalBar` sticky above safe area (total, ⌃ breakdown, Save). Save: `validate()` → toast message on error; else `useCreateInvoice` with `buildPayload()` → navigate to `/invoices/<newId>` (replace history). Leaving while `isDirty` → `ConfirmSheet` "Discard this bill?" (also on Android Back).

- [ ] **Step 4: Run tests + type-check** — `npx vitest run src/app/screens/new-invoice` PASS; `npx tsc --noEmit -p .` exit 0.

- [ ] **Step 5: APK on phone:** create the Task 3 test bill (gross 10.5, less 0.25, Gold 22K, labour 500; discount 100; old gold 2000; cash 50000) → total **₹1,40,162**, balance **₹90,162**, same as the website; after save the invoice opens with Print; Back with unsaved items asks to discard; keypads correct on each field; date uses the Android calendar. Delete the test invoice.

- [ ] **Step 6: Commit**

```bash
git add src/app/screens
git commit -m "feat(app): new invoice flow with item sheets and sticky total"
```

### Task 9: Customers

**Files:**
- Create: `src/app/screens/CustomersScreen.tsx`, `src/app/screens/CustomerScreen.tsx` (handles `/customers/new` and `/customers/:id`)

**Interfaces:**
- Consumes: `useCustomers({ search, page, limit })`, `useCustomer(id)`, `useCreateCustomer`, `useUpdateCustomer`, `useDeleteCustomer`; `ListRow`, `Fab`, `ConfirmSheet`, `PullToRefresh`, `phoneInputProps`. Customer form fields and payload shape exactly as `src/pages/customers.tsx` uses today.

- [ ] **Step 1: Implement** list (search bar, rows name + phone, pull to refresh, `Fab` → `/customers/new`) and the customer screen (form; Save; ⋮ → Delete with confirm → back). Validation messages as the website's customer dialog.
- [ ] **Step 2: Type-check** — `npx tsc --noEmit -p .` — exit 0.
- [ ] **Step 3: APK on phone:** search, add, edit, delete (confirm); phone field opens the phone keypad.
- [ ] **Step 4: Commit** — `git add src/app/screens && git commit -m "feat(app): customers list and customer screen"`

### Task 10: Settings screens and login screen (password only)

**Files:**
- Create: `src/app/screens/SettingsScreen.tsx`, `src/app/screens/settings/{ShopDetailsScreen,TaxRatesScreen,ProductTypesScreen}.tsx`, `src/app/screens/LoginScreen.tsx`

**Interfaces:**
- Consumes: `useSettings`, `useUpdateSettings` (save full settings object as the website does), helpers from Task 3, `useAuth()` (`login(email, password)`, `logout()`), keypad props.
- Produces: `SettingsScreen` renders a grouped list with a **"Fingerprint login" row slot** (`fingerprintRow?: ReactNode` prop) that Task 11 fills; Log out calls an `onLogout` prop (Task 11 wraps it to also clear fingerprint).

- [ ] **Step 1: Implement**: Settings list (Shop details · Tax rates · Product types · Fingerprint login slot · Log out with confirm). Shop details: name, address, phone (`phoneInputProps`), email, GST number, logo (pick via `<input type="file" accept="image/*">`, `readLogoAsDataUrl`, preview, remove). Tax rates: CGST %, SGST % (`decimalInputProps`). Product types: list with name, rate per 10 g (`decimalInputProps`), HSN (`digitsInputProps`); add/remove via Task 3 helpers. Each sub-screen saves with `useUpdateSettings` and shows the website's success/error texts. Login: logo, email, password, Sign in, errors as today.
- [ ] **Step 2: Type-check** — `npx tsc --noEmit -p .` — exit 0.
- [ ] **Step 3: APK on phone:** each settings screen saves and the website shows the same values; logo upload > 2MB shows "Logo size should be less than 2MB"; log out returns to login; login works.
- [ ] **Step 4: Commit** — `git add src/app/screens && git commit -m "feat(app): settings screens and app login"`

### Task 11: Fingerprint login and phone-lock detection

**Files:**
- Modify: `package.json` (`@capgo/capacitor-native-biometric@^8.9.3`)
- Create: `android/app/src/main/java/com/mjjewellers/billing/DeviceLockPlugin.java`; Modify `MainActivity.java` (`registerPlugin(DeviceLockPlugin.class)` before `super.onCreate`)
- Create: `src/app/auth/biometric.ts`, `src/app/auth/lock-state.ts`, `src/app/auth/useAppLock.ts`, `src/app/screens/LockScreen.tsx`
- Test: `src/app/auth/__tests__/lock-state.test.ts`
- Modify: `src/app/AppRoot.tsx` (lock gate), `LoginScreen.tsx` (fingerprint button + auto prompt + "Use password instead"), `SettingsScreen.tsx` usage (switch + logout wrapper)

**Interfaces:**
- Produces:
  - Native `DeviceLock` plugin (`@CapacitorPlugin(name = "DeviceLock")`): registers a receiver for `Intent.ACTION_SCREEN_OFF` on `load()`; method `consumeLockedFlag()` resolves `{ locked: boolean }` = whether the screen turned off since the last call, then resets it. Unregister in `handleOnDestroy`.
  - `lock-state.ts` (pure):
    - `shouldRequireUnlock(s: { fingerprintEnabled: boolean; coldStart: boolean; lockedSinceLastUnlock: boolean }): boolean` → `fingerprintEnabled && (coldStart || lockedSinceLastUnlock)`
    - `resolveBiometricLoginResult(r: "ok" | "invalid-credentials" | "network-error" | "cancelled"): { action: "enter" | "delete-credentials-and-show-password" | "show-error" | "stay-locked" }`
  - `biometric.ts`: `isFingerprintAvailable(): Promise<boolean>`; `isFingerprintEnabled(): Promise<boolean>` (credentials exist for server `"mj-billing"`); `enableFingerprint(email, password): Promise<void>` (verifyIdentity, then `setCredentials({ username, password, server: "mj-billing" })`); `unlockWithFingerprint(): Promise<{ email: string; password: string } | null>` (verifyIdentity with device-credential fallback, then `getCredentials`); `disableFingerprint(): Promise<void>` (`deleteCredentials`).
  - `useAppLock()`: `{ locked: boolean; unlock(): Promise<void> }`; on cold start and on `App` `resume` calls `DeviceLock.consumeLockedFlag()` and applies `shouldRequireUnlock`.

- [ ] **Step 1: Install plugin (only heavy command)** — `npm install @capgo/capacitor-native-biometric@^8.9.3` — added.

- [ ] **Step 2: Write the failing tests**

```ts
// src/app/auth/__tests__/lock-state.test.ts
import { describe, it, expect } from "vitest";
import { shouldRequireUnlock, resolveBiometricLoginResult } from "../lock-state";
describe("shouldRequireUnlock", () => {
  it("never asks when fingerprint is off", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: false, coldStart: true, lockedSinceLastUnlock: true })).toBe(false));
  it("asks on cold start", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: true, coldStart: true, lockedSinceLastUnlock: false })).toBe(true));
  it("does not ask after only switching apps", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: true, coldStart: false, lockedSinceLastUnlock: false })).toBe(false));
  it("asks after the phone was locked", () =>
    expect(shouldRequireUnlock({ fingerprintEnabled: true, coldStart: false, lockedSinceLastUnlock: true })).toBe(true));
});
describe("resolveBiometricLoginResult", () => {
  it("deletes stored login when the password no longer works", () =>
    expect(resolveBiometricLoginResult("invalid-credentials").action).toBe("delete-credentials-and-show-password"));
  it("stays locked when the user cancels", () =>
    expect(resolveBiometricLoginResult("cancelled").action).toBe("stay-locked"));
  it("enters on success and shows an error when offline", () => {
    expect(resolveBiometricLoginResult("ok").action).toBe("enter");
    expect(resolveBiometricLoginResult("network-error").action).toBe("show-error");
  });
});
```

- [ ] **Step 3: Run to verify failure** — `npx vitest run src/app/auth` — FAIL.

- [ ] **Step 4: Implement** `lock-state.ts` → run tests → PASS. Then the native plugin, `biometric.ts`, `useAppLock`, and wiring:
  - After a successful password login, if `isFingerprintAvailable()` and not enabled → sheet "Use fingerprint to log in?" (Yes → `enableFingerprint(email, password)`).
  - Cold start with fingerprint on: show `LockScreen` (logo + fingerprint button), prompt automatically; on success, if not logged in or the refresh fails, call `login(email, password)` with the stored credentials; map the outcome through `resolveBiometricLoginResult` (401/400 from login → `invalid-credentials`). If tokens are still valid, just unlock.
  - `LockScreen` covers all content while locked (no previous screen visible).
  - Settings switch: on → asks for password once (sheet) then `enableFingerprint`; off → `disableFingerprint`. Log out → `disableFingerprint()` then `logout()`.
  - Login screen: fingerprint button when enabled; "Use password instead" always visible then.
  - Phones without enrolled fingerprints: no offer, no switch (switch shows "Not set up on this phone").

- [ ] **Step 5: Type-check** — `npx tsc --noEmit -p .` — exit 0.

- [ ] **Step 6: APK on phone** (owner present for fingerprint): enable after login; force-stop and reopen → prompt; switch to WhatsApp and back → no prompt; lock phone, unlock, return → prompt; cancel → stays locked with button; PIN fallback works; disable in Settings → no prompt; log out → fingerprint off; change the password on the website, then reopen → stored login deleted, password form shown.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json android/app/src/main/java src/app
git commit -m "feat(app): fingerprint login with re-lock after the phone is locked"
```

### Task 12: Keypad/date audit, version bump, release build, full verification

**Files:**
- Modify: any `src/app/**` field missing the right keypad props; `android/app/build.gradle` (`versionCode 2`, `versionName "1.1"`)

- [ ] **Step 1: Audit keypads and dates**

Run: `grep -rnE "<Input|<input" src/app | grep -vE "decimalInputProps|digitsInputProps|phoneInputProps|type=\"(date|file|search|email|password|text)\"|NativeDateInput"`
Expected: no number-like fields without keypad props (review each remaining hit by hand). Every date field uses `NativeDateInput`.

- [ ] **Step 2: Run all unit tests** — `npm test` — all PASS.

- [ ] **Step 3: Type-check app and API (one at a time)** — `npx tsc --noEmit -p .`, then `cd api && npx tsc --noEmit -p .` — both exit 0.

- [ ] **Step 4: Website regression (heavy, alone)** — `npx vite build` (web mode) → `dist/sw.js` exists; `npm run preview` + API: sidebar layout, invoice table, print, create the Task 3 test bill (₹1,40,162), settings save — all as before.

- [ ] **Step 5: Release APK (heavy, alone)** — bump version, `npm run apk`, install on the phone; walk the spec's checklist once in light and once in dark mode: Home order, Invoices, invoice payment correction, New invoice, Customers, Settings, Back button, keypads, native calendars, printing, fingerprint flows.

- [ ] **Step 6: Commit**

```bash
git add src/app android/app/build.gradle
git commit -m "chore(app): keypad audit and version 1.1"
```
