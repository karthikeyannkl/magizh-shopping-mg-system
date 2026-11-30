# MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING SYSTEM
## Standalone Production-Ready Source Code & Architecture Guide

---

### 1. PROJECT IDENTIFICATION & METADATA

- **Project Name:** MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING SYSTEM
- **Root Folder Name:** `MAGIZH_SHOPPING_MG_MEMBERSHIP_LEVEL_TRACKING_V1`
- **Official ZIP Archive:** `MAGIZH_SHOPPING_MG_MEMBERSHIP_LEVEL_TRACKING_V1.zip`
- **Application Type:** Mobile-First Full-Stack Web Application (Express.js + React + SQLite)
- **Module Name:** MG LEVEL TRACKING
- **Coin Currency:** MG Coin
- **Member ID Format:** Sequential `MG` prefix (e.g. `MG00001`, `MG00002`, `MG00003`)
- **Branding Audit:** **100% Zero B5 Coupling** (0 B5 code, 0 B5 APIs, 0 B5 SSO, 0 B5 iframes, 0 B5 DB dependencies)

---

### 2. COMPLETE FOLDER STRUCTURE

```
MAGIZH_SHOPPING_MG_MEMBERSHIP_LEVEL_TRACKING_V1/
├── PROJECT_VERSION.txt              # Official project metadata & version specification
├── .gitignore                       # Standard Git exclusions (node_modules, dist, etc.)
├── package.json                     # NPM project manifest & scripts
├── tsconfig.json                    # TypeScript compiler configuration
├── vite.config.ts                   # Vite bundler & reverse proxy config
├── tailwind.config.js               # Tailwind CSS theme (Magizh green, MG amber, cream)
├── postcss.config.js                # PostCSS configuration
├── index.html                       # HTML5 entrypoint with Plus Jakarta Sans typography
├── README.md                        # Master documentation & setup guide
├── GITHUB_UPLOAD_GUIDE.md           # Step-by-step GitHub upload instructions
├── DEPLOYMENT_GUIDE.md              # VPS, Cloud & Container deployment instructions
├── server/
│   ├── server.js                    # Express HTTP server with SPA catch-all routing
│   ├── api.js                       # Comprehensive REST API routes
│   ├── db.js                        # SQLite WebAssembly database driver & auto-seed
│   ├── schema.sql                   # 12 relational database tables & performance indexes
│   ├── auth.js                      # Secure user & administrative authentication engine
│   ├── seed.js                      # Default seed script (Admin, MG00001, MG00002, L1-L7)
│   ├── services/
│   │   ├── membershipService.js     # User registration, ₹1,100 payment approval & rejection
│   │   ├── referralService.js       # Atomic MG Member IDs, 4-tier commissions & network trees
│   │   ├── mgSeniorityQueueService.js # L1-L7 independent queues, 5-slot progression & solvency
│   │   └── mgWalletService.js       # 3-Wallet ledger (Shopping Cash, MG Coin, Cash Payout)
│   ├── tests/
│   │   └── run_all_tests.mjs        # 26-test automated test suite (100% pass verification)
│   └── data/
│       └── magizh_mg.sqlite         # SQLite database file (auto-generated at runtime)
└── src/
    ├── main.tsx                     # React 18 application bootstrapper
    ├── App.tsx                      # Dynamic URL router (/join/:refCode, /admin, /user)
    ├── index.css                    # Tailwind CSS directives
    ├── types.ts                     # TypeScript data contracts & interfaces
    ├── context/
    │   └── AuthContext.tsx          # User & Admin persistent authentication provider
    └── components/
        ├── common/
        │   └── Navbar.tsx           # Global header with logo, profile, and admin badges
        ├── auth/
        │   ├── LoginPage.tsx        # User login page with 1-click test accounts
        │   └── RegisterPage.tsx     # Dynamic registration with locked sponsor attribution
        ├── user/
        │   ├── UnifiedUserPortal.tsx # 3-tab portal (Membership, Wallets, Level Tracking)
        │   ├── MembershipActivation.tsx # ₹1,100 payment proof submission & status
        │   ├── ReferralHub.tsx      # Copy link, WhatsApp share, 4-tier tree & 3-ref goal
        │   ├── WalletsRewards.tsx   # Shopping Cash, MG Coin & Cash transaction ledger
        │   └── MgLevelTracking.tsx  # L1-L7 queues, 5 slots, Option A upgrade vs Option B close
        └── admin/
            ├── AdminPanel.tsx       # 10-tab administrative management console
            ├── AdminSidebar.tsx     # Responsive administrative sidebar navigation
            └── AdminLogin.tsx       # Administrative authentication with default credentials
```

---

### 3. PRE-CONFIGURED DEFAULT TEST ACCOUNTS

| Role | Member ID | Email / Username | Password | Status | Notes |
|:---|:---:|:---|:---:|:---:|:---|
| **Super Administrator** | `MG00000` | `admin` / `admin@magizhshopping.com` | `adminpassword123` | **ACTIVE** | Full administrative rights to approve ₹1,100 payments, process payouts, adjust rules. |
| **Founding Member** | `MG00001` | `karthik@example.com` | `pass123` | **ACTIVE** | Level 1 Seniority #1, Queue Head, active referral link available. |
| **Member 2** | `MG00002` | `sathya@example.com` | `pass123` | **ACTIVE** | Sponsored by `MG00001`. Tier 1 referral relationship. |
| **Member 3** | `MG00003` | `priya@example.com` | `pass123` | **ACTIVE** | Sponsored by `MG00001`. |

---

### 4. QUICK START INSTRUCTIONS (LOCAL MACHINE)

#### Step 1: Install Dependencies
Open a terminal in the project root:
```bash
npm install
```

#### Step 2: Seed Initial Database
Seed initial levels, admin account, and mock members:
```bash
npm run seed
```

#### Step 3: Run Automated Test Suite
Verify that all 26 tests pass 100%:
```bash
npm test
```

#### Step 4: Build Frontend Assets
Compile optimized production assets:
```bash
npm run build
```

#### Step 5: Start the Server
Start the production server:
```bash
npm start
```
The application will be live at:
- **User Portal:** [http://localhost:3001/user](http://localhost:3001/user)
- **Admin Console:** [http://localhost:3001/admin](http://localhost:3001/admin)
- **Referral Link Test:** [http://localhost:3001/join/MG00001](http://localhost:3001/join/MG00001)

---

### 5. HOW REFERRAL LINKS WORK

1. **Unique Link Format:**
   ```
   https://your-deployed-domain/join/MG00001
   ```
   (Also supports query parameters: `https://your-deployed-domain/join?ref=MG00001` or `/user?ref=MG00001`)

2. **Automatic Sponsor Attribution:**
   - When a new customer opens the link, the frontend detects `MG00001` and calls `GET /api/referral/validate/MG00001`.
   - The verified sponsor's name is locked and displayed with a green checkmark badge.
   - Self-referrals and invalid sponsor IDs are strictly blocked.
   - Sponsor attribution is persisted in `sessionStorage` across page reloads.

3. **4-Tier Commission Rules:**
   When the new member submits their ₹1,100 activation fee and Admin approves it:
   - **Tier 1 (Direct Sponsor):** ₹100 credited to Cash Wallet
   - **Tier 2 (Sponsor's Sponsor):** ₹50 credited
   - **Tier 3 (3rd Level Up):** ₹25 credited
   - **Tier 4 (4th Level Up):** ₹25 credited
   - **Tier 5+:** **ZERO** (Strict hard-coded cutoff).

4. **Three-Referral Goal (Reporting-Only Mode):**
   - Members see their progress toward 3 referrals (`0/3`, `1/3`, `3/3`).
   - `legal_compliance_override = 1` ensures that payouts are **not blocked** for members with fewer than 3 referrals until formal Indian legal approval is obtained.

---

### 6. HOW THE ADMIN PORTAL WORKS

1. Navigate to: `https://your-deployed-domain/admin`
2. Log in using default credentials:
   - **Username:** `admin`
   - **Password:** `adminpassword123`
3. **Admin Capabilities:**
   - **Membership Approvals:** Inspect pending ₹1,100 payments, view Bank UTRs, and click "Approve ₹1,100" to activate members and trigger seniority queue positions.
   - **Level Tracking & Queues:** View Level 1 to 7 seniority sequences, monitor Queue Heads, and inspect 5-slot progress.
   - **Incentive Payouts:** Process Option A (Upgrade + Cash) or Option B (Close Level) requests by entering Bank UTR numbers. Idempotency prevents accidental double-credits.
   - **Retail Solvency Monitor:** Real-time formula check ensuring incentives never exceed the 40% Net Profit pool.
   - **Dynamic Levels:** Create Level 8, Level 9, etc., with custom fees and slot rules.

---

### 7. PRODUCTION RETAIL PROFIT SOLVENCY FORMULA

$$\text{Net Available Profit} = \text{Product Sales Gross} - \text{COGS (55\%)} - \text{Operating Expenses (15\%)}$$
$$\text{Sales Incentive Budget Pool} = \text{Net Available Profit} \times 40\%$$
$$\sum (\text{Referral Payouts} + \text{Seniority Payouts}) \le \text{Sales Incentive Budget Pool}$$

All incentives are funded strictly from genuine Magizh Shopping retail sales margins, never from joining deposits.

---

### 8. VERIFIED AUTOMATED TEST RESULTS (26 / 26 PASSED)

```
========================================================================
MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING SYSTEM
COMPREHENSIVE AUTOMATED VERIFICATION SUITE
========================================================================

✅ PASS [1]: 1. User Registration (Created member ID: MG00004)
✅ PASS [2]: 2. User Login (Authenticated suresh@example.com)
✅ PASS [3]: 3. Admin Login (Super Administrator Token Generated)
✅ PASS [4]: 4. Admin Page Access / Data Authorization
✅ PASS [5]: 5. Referral Link Generation (https://magizhshopping.com/join/MG00004)
✅ PASS [6]: 6. Referral Link Validation (Sponsor validated: Suresh Kumar)
✅ PASS [7]: 7. Referral Sponsor Capture & Registration
✅ PASS [8]: 8. Referral Attribution Persistence in DB
✅ PASS [9]: 9. WhatsApp Referral Sharing Link
✅ PASS [10]: 10. Self-Referral Prevention (Blocked self-sponsor)
✅ PASS [11]: 11. MG Member ID Generation Safe Sequence (MG00006)
✅ PASS [12]: 12. Membership Payment Submission (₹1,100 UTR)
✅ PASS [13]: 13. Admin Membership Approval (Application approved, ACTIVE)
✅ PASS [14]: 14. Sequential Seniority Numbering (Level 1 Seniority #4)
✅ PASS [15]: 15. L1–L7 Slot Calculations Rules (L1=5, L2=10, L3=10, L4=5, L5=5, L6=5, L7=Configurable)
✅ PASS [16]: 16. Future Level Creation (Dynamic Level 8 created with ₹300,000 fee)
✅ PASS [17]: 17. Four-Level Referral Tracking (Tier 1 = ₹100)
✅ PASS [18]: 18. MG Coin & Wallet Ledger Credit (Beneficiary credited)
✅ PASS [19]: 19. Wallet Transaction History (Audit logged)
✅ PASS [20]: 20. Option A Upgrade Fee Deduction & Cashout Calculation (Deducted L2 fee ₹3,500, Net Cash ₹1,500)
✅ PASS [21]: 21. Cash Payment Approval & Bank UTR (Status: PAID, UTR: UTR-BANK-778899)
✅ PASS [22]: 22. Option A Automatic Next Level Seniority Promotion (Promoted to Level 2 Seniority #1)
✅ PASS [23]: 23. Duplicate Payment Prevention (Idempotency: "Already paid.")
✅ PASS [24]: 24. Retail Profit Solvency Guarantee (Budget: ₹20,400 >= Disbursed: ₹5,300)
✅ PASS [25]: 25. Three-Referral Reporting-Only Mode (Approved ₹1,000 available without blocking)
✅ PASS [26]: 26. Strict ZERO B5 Branding, API, SSO or Iframe Audit (Scanned 25 files -> 0 B5 references)

TEST SUITE RESULTS: 26 / 26 TESTS PASSED (100%)
========================================================================
```
