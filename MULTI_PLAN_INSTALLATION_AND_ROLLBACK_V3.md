# MAGIZH SHOPPING – MG MULTI-PLAN MEMBERSHIP SYSTEM (V3)
## Installation, Migration, Rollback & Verification Guide

---

## 1. Overview
This incremental Multi-Plan Membership update enhances the existing **MAGIZH SHOPPING + MG MEMBERSHIP Unified Application** without rebuilding or redesigning the existing application, and without altering the original **₹1,100 Starter Membership Plan** or any existing member records, Member IDs (`MGxxxxx`), wallets, or orders.

### Key Capabilities Delivered
1. **Admin Plan Management (`MG Membership → Plan Management`)**:
   - Create unlimited membership plans (`Growth – ₹2,000`, `Premium – ₹3,000`, `Elite – ₹5,000`, etc.) with independent L1–L7+ level configurations.
   - Configurable plan durations: `3_MONTHS`, `6_MONTHS`, `1_YEAR`, `2_YEARS`, `LIFETIME`, and `CUSTOM` (custom days), plus configurable grace period (approved default: **15 days**).
   - Admin toggle per new plan for 4-tier referral cash payouts (`referral_payout_enabled`) and activation wallet credits (`activation_shopping_cash`, `activation_mg_coins`), with immutable plan versioning (`mg_membership_plan_versions`) and audit logging (`mg_admin_configuration_audit`).
   - Original `₹1,100 Starter` plan (`PLAN_STARTER_1100`) is locked against accidental joining-fee modification.
2. **One Login, One Canonical Member ID (`MGxxxxx`), Multiple Active Plans**:
   - Any authenticated Shopping user can purchase and hold multiple plans simultaneously under their existing Shopping login, single `MGxxxxx` Member ID, and single referral link (`/join/MGxxxxx`).
3. **Strictly Isolated Plan-Wise Level Tracking, Seniority & Slot Engine**:
   - Every plan maintains its own independent Level configuration (`mg_plan_level_configurations`), Seniority Queue (`mg_plan_seniority_queues`), Incremental Slot Counter (`mg_plan_slot_records`), Upgrade/Withdrawal Requests (`mg_plan_upgrade_requests`), and Expiry/Renewal Lifecycle (`mg_plan_expiry_records`).
   - Slot progression in one plan (e.g., `Growth`) NEVER modifies seniority counters, slot progress, or eligibility in `Starter`, `Premium`, or `Elite`.
4. **Zero Referral Multiplication & Duplicate Credit Protection**:
   - `mg_plan_referral_attributions` enforces `UNIQUE(source_enrollment_id, beneficiary_member_id, referral_tier)` so owning 4 active plans never multiplies a single downline enrollment's referral commission.
   - `mg_plan_financial_idempotency` guarantees atomic single-credit protection even on concurrent or replayed Admin approvals.
5. **Approved 15-Day Grace Period & Plan Expiry Policy**:
   - Time-based plans transition cleanly: `ACTIVE → GRACE_PERIOD (15 days: in-progress slots finish) → EXPIRED (future Option A upgrades & new slot progress paused for that plan only; earned balances & other active plans 100% protected) → RENEWED (history & seniority preserved)`.
   - `LIFETIME` plans (`Starter – ₹1,100`) NEVER expire.

---

## 2. Files Included in Correction-Only Patch (`MAGIZH_SHOPPING_MULTI_PLAN_CORRECTION_PATCH_V3.zip`)

| File Path | Action | Purpose |
|---|---|---|
| `migrations/004_mg_multi_plan_membership.sql` | Added | 10 additive normalized Multi-Plan tables & composite uniqueness indexes |
| `migrations/004_mg_multi_plan_rollback.sql` | Added | Clean non-destructive rollback script (preserves all existing Starter/Shopping data) |
| `server/mg/mgSchema.js` | Modified | Executes Migration 004, seeds `PLAN_STARTER_1100`, losslessly backfills all existing members/seniority/slots |
| `server/mg/services/mgMultiPlanService.js` | Added | Complete Multi-Plan backend engine (CRUD, versioning, enrollments, isolated queues/slots, referrals, grace/expiry/renewal, reports) |
| `server/mg/mgApi.js` | Modified | Wires User & Admin Multi-Plan REST endpoints under `/api/mg/plans*` & `/api/mg/admin/plans*` |
| `src/components/admin/AdminSidebar.tsx` | Modified | Adds `Plan Management` (`mg_plans`) submenu inside collapsible `MG Membership` sidebar section |
| `src/components/admin/AdminPanel.tsx` | Modified | Registers `mg_plans` in URL-preserved Admin sidebar tabs |
| `src/components/mg/MgAdminConsole.tsx` | Modified | Maps `mg_plans` tab to `<MgAdminPlanManager />` |
| `src/components/mg/MgAdminPlanManager.tsx` | Added | Complete Admin Plan Management UI (Plans CRUD, Plan Levels, Plan Payment Approvals with Yes/No Modal, Plan Reports & Isolated Queues) |
| `src/components/mg/MgMultiPlanHub.tsx` | Added | Complete User Multi-Plan Dashboard UI (Plan Cards, Buy/Renew with QR & Screenshot Upload, Isolated Level/Seniority & 3-State Slot Colors, Plan-Wise Income & Consolidated Read-Only Summary) |
| `src/components/mg/MgMembershipPortal.tsx` | Modified | Integrates `<MgMultiPlanHub />` alongside preserved Starter Membership, Wallets & Level Tracking tabs |
| `server/tests/multi_plan_22_tests.mjs` | Added | Complete 22-test Multi-Plan Staging Verification Suite |
| `MULTI_PLAN_INSTALLATION_AND_ROLLBACK_V3.md` | Added | Installation, migration & rollback instructions |

---

## 3. Safe Staging / Production Deployment Steps

> **IMPORTANT:** Always take a full database backup before applying any update.

```bash
# 1. Backup existing SQLite database
cp server/data/magizh.sqlite server/data/magizh.sqlite.pre_multiplan_backup

# 2. Extract correction patch into project root (or deploy complete source ZIP)
unzip -o MAGIZH_SHOPPING_MULTI_PLAN_CORRECTION_PATCH_V3.zip -d .

# 3. Rebuild frontend bundle
npm run build

# 4. Start server (Migration 004 & lossless Starter backfill run automatically & idempotently on startup)
PORT=3003 node server/server.js

# 5. Verify 22 Multi-Plan staging tests
TEST_BASE_URL=http://127.0.0.1:3003 node server/tests/multi_plan_22_tests.mjs
```

---

## 4. Safe Rollback Procedure
Because Migration 004 is 100% additive and never modifies existing Shopping or Starter tables:
1. Stop the application server.
2. Either restore `server/data/magizh.sqlite.pre_multiplan_backup`, **OR** run `migrations/004_mg_multi_plan_rollback.sql` against `server/data/magizh.sqlite` to drop only the 10 `mg_plan_*` / `mg_membership_plan*` additive tables.
3. Revert the 6 modified source files and remove the 4 newly added Multi-Plan source files, then run `npm run build` and restart.
