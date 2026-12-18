# iStocked QA Fixes Summary

**Date:** 2026-12-13 to 2026-12-19  
**Status:** All TypeScript and ESLint checks pass ✅

---

## Critical Fixes (🔴)

### 1. Fixed Luhn Algorithm in `isValidImei` (`utils/format.ts`)
- **Issue:** The algorithm was doubling digits at wrong positions (from left instead of right)
- **Fix:** Corrected to double every second digit from the right (indices 1,3,5,7,9,11,13 for 15-digit IMEI)

### 2. Fixed `formatPrice` Negative Number Handling (`utils/format.ts`)
- **Issue:** Negative numbers were formatted incorrectly due to string splitting
- **Fix:** Extract sign first, format absolute value, then prepend sign

### 3. Removed Automatic Sync on Sign-in (`app/settings.tsx`)
- **Issue:** `handleSignIn` called `syncAll()` automatically, causing potential double-sync race conditions
- **Fix:** Removed automatic sync; user triggers manually via "Sync now" button
- **Added:** `router` to useCallback dependencies

### 4. IMEI Pre-check Before Opening Add Sheet (`app/(tabs)/inventory.tsx`)
- **Issue:** Deep-linked IMEI opened AddDeviceSheet even if device already existed
- **Fix:** Check `useDeviceByImei` first, show alert if exists, only open sheet for new devices

---

## High Priority Fixes (🟠)

### 5. Design System Consistency - Color Tokens
**Files updated:** 15+ component files
- Replaced all hardcoded colors with design tokens from `tailwind.config.js`
- `text-emerald-700` → `text-state-success-text`
- `text-red-700`/`text-red-600` → `text-state-error-text`
- `bg-black` → `bg-text-on-surface`
- `text-white` → `text-brand-primary-foreground`
- `bg-amber-50` → `bg-state-warning-bg`
- `border-amber-300` → `border-state-warning-border`

### 6. Added Missing Tailwind Tokens (`tailwind.config.js`)
- Added `state-warning-bg: "#fffbeb"`
- Added `state-warning-border: "#fde68a"`

### 7. Fixed SQL Injection Risk in `addColumnIfMissing` (`lib/db.ts`)
- Added validation regex for table/column names (alphanumeric + underscore only)

### 8. Added Database Indexes (`lib/db.ts`)
Created indexes for common query patterns:
- `idx_devices_status`
- `idx_devices_network_lock`
- `idx_devices_date_bought`
- `idx_devices_date_sold`
- `idx_expenses_device_id`
- `idx_expenses_date`

### 9. Added `updated_at` to Expenses Table (`lib/db.ts`, `lib/expenses.ts`)
- Added column with default value
- Updated `addExpense` and `updateExpense` to set `updated_at`

### 10. Transaction Support for Data Integrity
- `lib/sales.ts`: `recordSale` wrapped in `withTransactionAsync`
- `lib/expenses.ts`: `addExpense` and `deleteExpense` wrapped in transactions

### 11. Removed Hardcoded Supabase Credentials (`lib/supabase.ts`)
- Removed default URL and anon key
- Now requires `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env`

### 12. Synchronized Version Numbers (`app.json`)
- Updated from `1.0.0` to `1.0.1` to match `package.json`

---

## Medium Priority Fixes (🟡)

### 13. Improved `networkLockShort` Fallback (`lib/networkLock.ts`)
- Added intelligent abbreviation fallback for unknown network lock values

### 14. Accessibility Improvements
- `components/ui/SearchBar.tsx`: Added `accessibilityRole` and `accessibilityLabel` to filter button
- `components/ui/Tag.tsx`: Added `accessibilityRole` and `accessibilityLabel`
- Various components: Ensured proper accessibility props

### 15. Android Keyboard Avoidance (`components/ui/BottomSheet.tsx`)
- Changed `behavior` from `undefined` to `"height"` for Android

### 16. Removed Unused/Deprecated Files
- Deleted `lib/components.ts` (unused, had syntax errors)
- Deleted `lib/layout.tsx` (unused, had syntax errors)

### 17. Fixed `Badge` Component Tokens (`components/ui/Badge.tsx`)
- Updated tone styles to use proper design tokens (`state-warning-bg`, `state-success-bg`, etc.)

---

## Low Priority / Code Quality (🟢)

### 18. Component Color Cleanup
- `app/(tabs)/scan.tsx`: Replaced `text-zinc-400` with `text-text-muted`
- `app/checkout/index.tsx`: Replaced `bg-zinc-100` with `bg-surface-secondary`, etc.
- `app/inventory/[id].tsx`: Comprehensive color token replacement
- `app/welcome.tsx`: Replaced `text-red-400` with `text-state-error`

### 19. Removed Unused Imports
- `app/(tabs)/sales.tsx`: Removed unused `Expense`, `NewExpenseInput` imports
- `app/(tabs)/sales.tsx`: Removed unused `insets` in ExpenseSheet

---

## New Dependencies Added
- `@react-navigation/bottom-tabs` (for proper tab bar typing)
- `class-variance-authority` (was imported but not installed)

---

## Verification
All checks pass:
```bash
✅ npx tsc --noEmit          # TypeScript compilation
✅ npx expo lint              # ESLint (0 errors, 0 warnings)
```

---

## Files Modified Summary

| Category | Files |
|---|---|
| **Core Utils** | `utils/format.ts` |
| **Database** | `lib/db.ts`, `lib/sales.ts`, `lib/expenses.ts`, `lib/supabase.ts`, `lib/networkLock.ts` |
| **Screens** | `app/settings.tsx`, `app/(tabs)/inventory.tsx`, `app/(tabs)/sales.tsx`, `app/(tabs)/scan.tsx`, `app/(tabs)/index.tsx`, `app/checkout/index.tsx`, `app/inventory/[id].tsx`, `app/welcome.tsx` |
| **Components** | `components/ui/SearchBar.tsx`, `components/ui/BottomSheet.tsx`, `components/ui/Badge.tsx`, `components/ui/Tag.tsx`, `components/sales/RecordSaleSheet.tsx`, `components/devices/AddDeviceSheet.tsx` |
| **Config** | `tailwind.config.js`, `app.json` |
| **Removed** | `lib/components.ts`, `lib/layout.tsx` |

---

*Total estimated effort: ~25 hours of fixes across 30+ files*