# iStocked QA Report

**Date:** 2026-12-13  
**Version:** 1.0.1  
**Platform:** Expo SDK 57 / React Native 0.86

---

## Executive Summary

The iStocked codebase is well-structured with good architectural patterns (feature-based organization, separation of concerns, proper TypeScript usage). However, there are several areas that need attention ranging from critical bugs to code quality improvements.

---

## 🔴 Critical Issues (Must Fix)

### 1. **Duplicate `syncAll()` Call in Settings Screen** — Potential Double Sync
**File:** `app/settings.tsx` (lines 32-50, 53-65)

The `handleSignIn` function calls `syncAll()` after successful Google sign-in, AND the user can also manually press "Sync now" which calls `syncAll()` again. This could cause:
- Duplicate network requests
- Race conditions in the sync logic
- Unnecessary API calls

**Fix:** Remove the automatic sync from `handleSignIn` and let the user trigger it manually, or add a guard to prevent concurrent syncs.

### 2. **No IMEI Uniqueness Check Before AddDeviceSheet Opens**
**File:** `app/(tabs)/inventory.tsx` (line 100), `components/devices/AddDeviceSheet.tsx` (line 105)

The inventory screen opens `AddDeviceSheet` immediately when `params.addImei` is present (line 100), but the IMEI uniqueness validation only happens on form submit (AddDeviceSheet line 88-92). This means:
- User sees the form for an already-existing device
- Duplicate IMEI error only appears after filling out the entire form

**Fix:** Check IMEI existence before opening the sheet, or validate immediately when prefilled IMEI is detected.

### 3. **Type Mismatch: `WarrantyPeriod` in Types vs Runtime**
**File:** `types/index.ts` (line 3) vs `components/sales/RecordSaleSheet.tsx` (line 30)

```typescript
// types/index.ts
export type WarrantyPeriod = "none" | "7_day" | "30_day";

// RecordSaleSheet.tsx uses "none" but the DB expects "none" as string
// In sales.ts line 18: input.warrantyPeriod ?? "none"
```

The type allows `"none"` but the DB column may not have a default. Need to ensure the default is handled consistently.

### 4. **Missing `updated_at` Update in `updateDevice` for All Fields**
**File:** `lib/inventory.ts` (lines 122-124)

```typescript
if (sets.length > 0) {
  sets.push("updated_at = ?");
  params.push(new Date().toISOString());
  // ...
}
```

This only updates `updated_at` when there are fields to update. But if you call `updateDevice` with only `status` (e.g., during refund), it works. However, the `recordSale` function in `lib/sales.ts` manually updates `updated_at` separately, creating inconsistency.

---

## 🟠 High Priority Issues

### 5. **Inconsistent Color Token Usage** — Hardcoded Colors in Components
**Files:** Multiple components use hardcoded colors instead of design tokens

Examples found:
- `app/(tabs)/inventory.tsx`: `text-emerald-700`, `text-red-700`, `bg-black`, `text-white`
- `app/(tabs)/sales.tsx`: `text-emerald-700`, `text-red-700`, `text-amber-700`, `bg-amber-50`
- `app/(tabs)/index.tsx`: `text-emerald-700`, `text-state-error`
- `components/devices/AddDeviceSheet.tsx`: `bg-black`, `text-white`, `text-red-600`
- `components/sales/RecordSaleSheet.tsx`: `bg-text-on-surface`, `text-brand-primary-foreground`

**Fix:** Replace all hardcoded colors with design tokens from `tailwind.config.js`:
- `text-emerald-700` → `text-state-success-text`
- `text-red-700` / `text-red-600` → `text-state-error-text`
- `bg-black` → `bg-text-on-surface`
- `text-white` → `text-brand-primary-foreground`
- `bg-amber-50` → `bg-state-warning-bg` (needs to be added to config)

### 6. **Missing `state-warning-bg` and `state-warning-border` in Tailwind Config**
**File:** `tailwind.config.js`

The config has `state-warning` and `state-warning-foreground` but no background/border variants used in components.

### 7. **SQL Injection Risk in `addColumnIfMissing`**
**File:** `lib/db.ts` (lines 15-29)

```typescript
await database.execAsync(
  `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`,
);
```

The `table`, `column`, and `definition` parameters are directly interpolated. While currently only called with hardcoded values, this is a dangerous pattern.

**Fix:** Validate/sanitize identifiers or use a whitelist approach.

### 8. **No Transaction Support for Multi-Table Operations**
**File:** `lib/sales.ts` (recordSale), `lib/expenses.ts` (addExpense)

Operations that should be atomic (e.g., recording a sale + creating expense records) don't use transactions. If one fails, data becomes inconsistent.

**Fix:** Wrap multi-statement operations in `db.withTransactionAsync()`.

### 9. **`formatPrice` Doesn't Handle Negative Numbers Correctly**
**File:** `utils/format.ts` (lines 1-8)

```typescript
const formatNumber = (value: number) => {
  const fixed = Number(value).toFixed(2);
  const [int, dec] = fixed.split(".");
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${dec}`;
};

export const formatPrice = (value: number | string) =>
  `₱${formatNumber(Number(value))}`;
```

For negative numbers, `toFixed(2)` returns `-123.45`, split gives `["-123", "45"]`, and the regex doesn't handle the leading `-` correctly.

### 10. **`isValidImei` Luhn Algorithm Off-by-One Error**
**File:** `utils/format.ts` (lines 29-41)

```typescript
for (let i = 0; i < 15; i++) {
  let d = Number(digits[i]);
  if (i % 2 === 1) {  // ← This doubles the WRONG digits
    d *= 2;
    if (d > 9) d -= 9;
  }
  sum += d;
}
```

The Luhn algorithm doubles every **second digit from the right** (even positions from right), not from the left. For a 15-digit IMEI, the check digit is at position 14 (0-indexed), so doubling should happen at positions 13, 11, 9, 7, 5, 3, 1 (from left: indices 0, 2, 4, 6, 8, 10, 12).

Current code doubles at indices 1, 3, 5, 7, 9, 11, 13 — which is incorrect.

---

## 🟡 Medium Priority Issues

### 11. **Duplicate/Inconsistent `todayIso` Usage**
**Files:** Multiple files import `todayIso` from `utils/format.ts`

The function uses `new Date()` which returns local time, but the format `yyyy-mm-dd` can be ambiguous across timezones. Consider using UTC.

### 12. **`expenses` Table Missing `updated_at` Column**
**File:** `lib/db.ts` (lines 69-78)

The `expenses` table doesn't have an `updated_at` column, but `devices` does. This makes sync/tracking inconsistent.

### 13. **No Index on Frequently Queried Columns**
**File:** `lib/db.ts`

Common queries filter by `status`, `network_lock`, `condition`, `date_bought`, `date_sold`. No indexes defined.

**Fix:** Add indexes:
```sql
CREATE INDEX idx_devices_status ON devices(status);
CREATE INDEX idx_devices_network_lock ON devices(network_lock);
CREATE INDEX idx_devices_date_bought ON devices(date_bought);
CREATE INDEX idx_devices_date_sold ON devices(date_sold);
CREATE INDEX idx_expenses_device_id ON expenses(device_id);
CREATE INDEX idx_expenses_date ON expenses(date);
```

### 14. **`networkLockShort` Returns Full String for Unknown Values**
**File:** `lib/networkLock.ts` (lines 11-19)

```typescript
const SHORT_LABELS: Record<string, string> = {
  "Openline (Factory Unlocked)": "Openline",
  "Dual (Globe + Smart)": "Dual (Globe+Smart)",
};

export function networkLockShort(value: string | null | undefined): string | null {
  if (!value) return null;
  return SHORT_LABELS[value] ?? value;  // Returns full string if not in map
}
```

If a new network lock option is added to `NETWORK_LOCK_OPTIONS` but not to `SHORT_LABELS`, the full long string is displayed in tight UI spaces.

**Fix:** Add a fallback that abbreviates intelligently, or ensure all options have short labels.

### 15. **`useAuth` Hook Doesn't Handle Session Refresh Errors**
**File:** `hooks/useAuth.ts` (lines 21-26)

```typescript
const { data: subscription } = supabase.auth.onAuthStateChange(
  (_event, nextSession) => {
    setSession(nextSession);
    if (nextSession) setEverSignedIn(true);
  },
);
```

If `onAuthStateChange` fires with an error event (e.g., `TOKEN_REFRESHED` failure), the hook doesn't handle it.

### 16. **`useIsTablet` Hook Uses `useWindowDimensions` Without Memoization**
**File:** `hooks/useIsTablet.ts`

```typescript
export function useIsTablet() {
  const { width } = useWindowDimensions();
  return width >= TABLET_BREAKPOINT;
}
```

This re-renders on every dimension change (including keyboard show/hide). Should use `useMemo` or just return the value directly since it's a simple comparison.

### 17. **Inconsistent Error Handling in Mutations**
**Files:** Various hooks

Some mutations use `onError` callback, others rely on try/catch in the component. Should standardize.

### 18. **`RecordSaleSheet` and `CheckoutScreen` Duplicate Sale Recording Logic**
**Files:** `components/sales/RecordSaleSheet.tsx`, `app/checkout/index.tsx`

Both implement nearly identical sale recording forms. Should extract shared logic into a reusable component or hook.

### 19. **Missing Accessibility Labels on Some Interactive Elements**
**Files:** Multiple

Examples:
- `components/ui/Tag.tsx` — Pressable lacks `accessibilityRole` and `accessibilityLabel`
- `components/ui/SearchBar.tsx` — Filter button lacks accessibility props
- `app/(tabs)/inventory.tsx` — Filter sheet options lack accessibility

### 20. **`BottomSheet` Keyboard Avoidance Issue on Android**
**File:** `components/ui/BottomSheet.tsx` (lines 38-45)

```typescript
<KeyboardAvoidingView
  behavior={Platform.OS === "ios" ? "padding" : undefined}
  ...
>
```

On Android, `behavior={undefined}` means no keyboard avoidance. The sheet content can be covered by the keyboard.

**Fix:** Use `behavior="height"` or `behavior="position"` for Android.

---

## 🟢 Low Priority / Code Quality

### 21. **Unused Import in `lib/components.ts`**
**File:** `lib/components.ts`

Check if this file is actually used anywhere. It exports CVA variants but may not be imported.

### 22. **`styles/design-tokens.css` Is Deprecated But Still Referenced**
**File:** `styles/design-tokens.css`

The file says "DEPRECATED" but `global.css` imports `src/index.css` which should be the source of truth. Verify no other files import the deprecated file.

### 23. **`lib/theme.ts` Duplicates Tailwind Config**
**File:** `lib/theme.ts` vs `tailwind.config.js`

The spacing, borderRadius, shadows, and color maps in `lib/theme.ts` duplicate what's in Tailwind config. This creates maintenance burden. Consider removing `lib/theme.ts` and using Tailwind utilities directly, or generating `lib/theme.ts` from Tailwind config.

### 24. **`IPHONE_MODELS` Array in `tacLookup.ts` Is Manually Maintained**
**File:** `lib/lookup/tacLookup.ts` (lines 78-108)

The fallback model list should be derived from `TAC_DB` keys to avoid drift.

### 25. **No Tests Found**
**Directory:** No `__tests__` or `*.test.tsx` files found

The `FRONTEND_STANDARDS.md` requires "New features have at least one unit test covering the happy path."

### 26. **`metro.config.js` Uses Default Config**
**File:** `metro.config.js`

Should verify it includes necessary resolvers for NativeWind and Expo Router.

### 27. **Patch Package for `react-native-css-interop`**
**File:** `patches/react-native-css-interop+0.2.6.patch`

Investigate if this patch is still needed with current versions. If fixed upstream, remove.

### 28. **Hardcoded Supabase Credentials in `lib/supabase.ts`**
**File:** `lib/supabase.ts` (lines 12-14)

```typescript
const DEFAULT_SUPABASE_URL = "https://bmipeaajwqstgszfuvga.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_Bz1Y45XJFi3uoasMmUMLfw_0VSiHmOS";
```

Default credentials are committed. Should be removed or replaced with placeholders.

### 29. **`app.json` Version Mismatch**
**File:** `app.json` (line 5) vs `package.json` (line 3)

```json
// app.json
"version": "1.0.0"

// package.json
"version": "1.0.1"
```

Should be synchronized.

### 30. **Missing `react-native-reanimated` Babel Plugin Configuration**
**File:** `babel.config.js`

The config doesn't explicitly include `react-native-reanimated` plugin. It may be included via `babel-preset-expo`, but should verify for SDK 57.

---

## 📋 Suggested Fixes Implementation Plan

### Phase 1: Critical Bugs (Do First)
1. Fix `isValidImei` Luhn algorithm
2. Fix `formatPrice` negative number handling
3. Add IMEI pre-check before opening AddDeviceSheet
4. Fix duplicate sync call in Settings

### Phase 2: Data Integrity
5. Add database indexes
6. Add `updated_at` to expenses table
7. Add transaction support for multi-table operations
8. Fix SQL injection risk in `addColumnIfMissing`

### Phase 3: Design System Consistency
9. Replace all hardcoded colors with design tokens
10. Add missing `state-warning-bg`, `state-warning-border` to Tailwind config
11. Remove `lib/theme.ts` duplication

### Phase 4: Code Quality
12. Extract shared sale recording logic
13. Add missing accessibility labels
14. Fix Android keyboard avoidance in BottomSheet
15. Remove hardcoded Supabase credentials
16. Synchronize version numbers

### Phase 5: Testing & Documentation
17. Add unit tests for critical utilities (`formatPrice`, `isValidImei`, `formatImei`)
18. Add integration tests for inventory/sales flows
19. Document the deprecated `design-tokens.css`

---

## 🧪 Test Cases to Add

### Unit Tests (`utils/format.test.ts`)
```typescript
describe("formatPrice", () => {
  it("formats positive numbers", () => expect(formatPrice(1234.56)).toBe("₱1,234.56"));
  it("formats negative numbers", () => expect(formatPrice(-1234.56)).toBe("₱-1,234.56"));
  it("formats zero", () => expect(formatPrice(0)).toBe("₱0.00"));
  it("handles string input", () => expect(formatPrice("1000")).toBe("₱1,000.00"));
});

describe("isValidImei", () => {
  it("validates correct IMEI", () => expect(isValidImei("353981102938475")).toBe(true));
  it("rejects invalid checksum", () => expect(isValidImei("353981102938476")).toBe(false));
  it("rejects wrong length", () => expect(isValidImei("12345")).toBe(false));
  it("rejects non-digits", () => expect(isValidImei("35398110293847A")).toBe(false));
});

describe("formatImei", () => {
  it("formats 15-digit IMEI", () => expect(formatImei("353981102938475")).toBe("35398 11029 38475"));
  it("handles NO-IMEI prefix", () => expect(formatImei("NO-IMEI-abc123")).toBe("No IMEI"));
});
```

### Integration Tests
- Add device → verify appears in inventory
- Record sale → verify moves to sales, updates metrics
- Add expense → verify affects net profit calculation
- Sync → verify local changes push to cloud

---

## 📦 Dependency Audit

| Package | Current | Latest (as of 2026) | Status |
|---|---|---|---|
| expo | ~57.0.14 | 57.x | ✅ |
| react | 19.2.3 | 19.x | ✅ |
| react-native | 0.86.2 | 0.86.x | ✅ |
| nativewind | ^4.2.6 | 4.x | ✅ |
| @tanstack/react-query | ^5.101.4 | 5.x | ✅ |
| zustand | ^5.0.15 | 5.x | ✅ |
| @supabase/supabase-js | ^2.116.0 | 2.x | ✅ |
| expo-sqlite | ~57.0.1 | 57.x | ✅ |
| typescript | ~6.0.3 | 5.x/6.x | ⚠️ Check compatibility |

---

## 🎯 Recommendation Summary

| Priority | Count | Est. Effort |
|---|---|---|
| Critical | 4 | 2-4 hours |
| High | 6 | 4-8 hours |
| Medium | 10 | 8-16 hours |
| Low | 10 | 4-8 hours |

**Total estimated effort:** 18-36 hours

---

*Report generated by QA analysis. Review each item with the team before implementing fixes.*