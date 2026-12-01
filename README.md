# AuctionTrust — Peer-to-Peer Auction & Trust Platform

AuctionTrust is a full-stack MERN auction marketplace engineered with a primary focus on trust scores, governance workflows, direct buyer-seller deal records, transparent dispute resolution, and security auditing.

---

## 🚨 Permanent Business Architecture: Zero Online Payment

> **CRITICAL ARCHITECTURAL PRINCIPLE:**
> AuctionTrust **NEVER** processes online payments, cards, UPI, digital wallets, or third-party gateways (such as Stripe, Razorpay, or PayPal). 
> 
> - **Transactions = Deal Records**: A transaction in AuctionTrust is a binding legal and audit record summarizing the winning bid, buyer details, seller details, product specifications, and fulfillment status.
> - **Winning Amount = Deal Value**: The transaction amount strictly reflects the final winning auction bid agreed upon by both parties.
> - **Settlement**: Physical or direct settlement occurs privately between buyer and seller. The platform governs reputation, trust scoring (+5 for successful completion, -5 for cancellations, -10 for adverse dispute rulings), and dispute resolution.

---

## 🌟 Core Features & Modules (Phases 1–14)

1. **Authentication & Role Management**:
   - Secure JWT and bcrypt password hashing with automatic role-based authorization (`ADMIN`, `SELLER`, `BUYER`).
   - Dynamic user profile management, contact address records, and immutable initial trust scores.
2. **Product Governance**:
   - Multi-image uploads with format (`.jpg`, `.jpeg`, `.png`, `.webp`) and 5MB size validation.
   - Seller draft creation, submission for admin review, rejection with mandatory feedback, and approval pipeline.
3. **Auction Lifecycle Engine**:
   - Automatic time-synchronized transitions (`DRAFT` → `SCHEDULED` → `LIVE` → `ENDED` / `CANCELLED`).
   - Starting prices, configurable bid increments, reserve prices, and real-time countdown clocks.
4. **Bidding Engine**:
   - Real-time minimum bid calculation, automatic `OUTBID` alerts, race-condition mitigation, and `WON` / `RESERVE_NOT_MET` resolution on expiration.
5. **Deal Records (Zero Payment)**:
   - Automated creation from ended auctions with winning bids.
   - Contact snapshots (buyer & seller phone, address, timestamp), status tracking (`PENDING` → `CONFIRMED` → `COMPLETED` / `CANCELLED`), and print/PDF documentation view.
6. **Trust Score & Two-Way Reviews**:
   - Idempotent trust score adjustments (+5 upon deal completion, -5 on cancellation).
   - Verified 1–5 star reviews with automatic average rating calculation and self-review prevention.
7. **Dispute & Resolution Management**:
   - Participant-only dispute filings on active deal records.
   - Two-way timeline statement responses, admin priority triage, and binding resolution decisions with automated penalty enforcement.
8. **In-App Notification Hub**:
   - Real-time bell dropdown and notifications page with unread badge counter, mark-as-read, mark-all-read, and isolated user feeds.
9. **Advanced Marketplace**:
   - Full-text search with 350ms debouncing, category/subcategory filtering, condition filters, status filters, price sliders, location filter, and multi-field sorting.
10. **Admin Analytics Dashboard**:
    - Real-time KPI cards (Users, Products, Auctions, Bids, Deals, Disputes, Trust Score) with date range filters (`today`, `7d`, `30d`, `90d`, `all`).
    - Custom SVG charts: Activity Area Chart, Deal Status Bar Chart, and Trust Score Distribution Histogram.
11. **Security & Immutable Audit Logs**:
    - Express hardening with `helmet`, origin-restricted CORS, rate-limiting on authentication routes, and 10MB payload size limits.
    - Admin Audit Trail viewer (`/admin/audit-logs`) with search, event filters, date range pickers, and metadata inspection modals.
12. **Global Professional Light Mode Design System**:
    - Accessible, high-contrast, polished UI with `:focus-visible` accessibility indicators and full responsiveness (320px to 1440px+).

---

## 👥 User Roles & Access Hierarchy

| Role | Dashboard Route | Allowed Capabilities |
| :--- | :--- | :--- |
| **BUYER** | `/buyer/dashboard` | Browse marketplace, place bids, manage active/won bids, confirm deals, review sellers, file disputes, receive notifications. |
| **SELLER** | `/seller/dashboard` | Create product drafts, upload images, submit products, schedule/publish auctions, monitor live bidding, confirm completed deals, review buyers. |
| **ADMIN** | `/admin/dashboard` | Product approvals/rejections, auction moderation, bid inspection, dispute resolution, platform analytics, immutable audit logs. |

---

## 🛠️ Technology Stack

| Component | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, React Router v6, Vanilla CSS (Design Tokens, Light Mode) |
| **Backend** | Node.js, Express 4, Helmet, Express-Rate-Limit, CORS, Multer, Dotenv |
| **Database** | MongoDB, Mongoose 8 (Compound indexing, Schema hooks) |
| **Authentication** | JSON Web Tokens (`jsonwebtoken`), Bcrypt (`bcryptjs`) |
| **Assets & Media** | Local disk storage (`backend/uploads/products/`) with MIME/extension sanitization |

---

## 📂 Project Directory Structure

```text
auction-project/
├── backend/
│   ├── config/             # Database connection & MongoDB setup
│   ├── controllers/        # Route controllers (Auth, Product, Auction, Bid, Transaction, Review, Dispute, Notification, Analytics, Audit)
│   ├── middleware/         # Auth, Role, Upload, and Security middlewares
│   ├── models/             # Mongoose schemas (User, Product, Auction, Bid, Transaction, Review, Dispute, DisputeResponse, Notification, AuditLog)
│   ├── routes/             # Express API route modules
│   ├── services/           # Business logic (NotificationService, AnalyticsService, AuditService)
│   ├── utils/              # Status synchronizer, admin seeder, notification types
│   ├── uploads/            # Static product image storage
│   ├── .env.example        # Backend environment variables template
│   ├── package.json
│   └── server.js           # Server entry point & Express configuration
│
├── frontend/
│   ├── public/             # Static public assets
│   ├── src/
│   │   ├── components/     # UI Components (Navbar, Footer, ProductCard, AuctionCard, BidForm, MarketplaceFilters, AnalyticsCard, AnalyticsCharts, etc.)
│   │   ├── context/        # AuthContext & global state providers
│   │   ├── pages/
│   │   │   ├── common/     # Home, Login, Register, Profile
│   │   │   ├── buyer/      # BuyerDashboard, Auctions (Marketplace), AuctionDetails, MyBids, Transactions, DealDetails, Disputes, DisputeDetails, Notifications
│   │   │   ├── seller/     # SellerDashboard, AddProduct, MyProducts, EditProduct, MyAuctions, CreateAuction, EditAuction
│   │   │   └── admin/      # AdminDashboard, ManageProducts, ProductReview, ManageAuctions, AdminAuctionDetails, ManageBids, ManageTransactions, ManageDisputes, DisputeDetails, AdminAnalytics, AuditLogs
│   │   ├── routes/         # ProtectedRoute & AppRoutes router
│   │   ├── services/       # backendConnection.js (Unified API client)
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css       # Global Light Mode Design System
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── scratch/                # Comprehensive Automated Test Suites (Phases 2–14)
├── PHASE_14_FINAL_REPORT.md
└── README.md
```

---

## 🚀 Getting Started Locally

### 1. Prerequisites
- **Node.js**: v18.x or higher installed.
- **MongoDB**: Local MongoDB instance running on `mongodb://127.0.0.1:27017` or MongoDB Atlas URI.

---

### 2. Backend Setup

```bash
cd backend
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your desired PORT, MONGO_URI, and JWT_SECRET

# Seed the platform Administrator account
npm run seed:admin

# Start backend server
npm start
```
The backend will initialize and listen on `http://localhost:5000`.

---

### 3. Frontend Setup

```bash
cd frontend
npm install

# Start Vite development server
npm run dev
```
The application will launch on `http://localhost:5173`.

---

### 4. Default Seed Administrator Credentials

- **Email**: `admin@auction.com`
- **Password**: `Admin@12345`
- **Role**: `ADMIN`

---

## 🧪 Comprehensive Automated Testing

Execute the complete regression test suite covering all phases (Phases 2 through 14 + Master QA):

```bash
# Master QA & Zero Payment Compliance
node scratch/master_qa_verification.js

# Phase 2 — Authentication & Roles
node scratch/test_phase2_auth.js

# Phase 3 — Product Management
node scratch/test_phase3_products.js

# Phase 4 — Auction Management
node scratch/test_phase4_auctions.js

# Phase 5 — Bidding System
node scratch/test_phase5_bidding.js

# Phase 6 — Transactions & Trust
node scratch/test_phase6_transactions.js

# Phase 7 — Deal Record Document & Payment Removal
node scratch/test_phase7_transaction_document.js

# Phase 8 — Disputes & Resolution Management
node scratch/test_phase8_disputes.js

# Phase 9 — In-App Notifications
node scratch/test_phase9_notifications.js

# Phase 10+11 — Advanced Marketplace + Admin Analytics
node scratch/test_phase10_11.js

# Phase 12+13 — Security Hardening, Audit Logs & Performance
node scratch/test_phase12_13.js

# Phase 14 — Final Production E2E Verification
node scratch/test_phase14_final.js
```

---

## 📦 Production Build

To generate an optimized production bundle for deployment:

```bash
cd frontend
npm run build
```

Production artifacts will be generated in `frontend/dist/`.

---

## 🔒 Security Summary

- **Authentication Rate Limiting**: Built-in protection against brute-force attempts on `/api/auth`.
- **Security Headers**: Helmet configured with `X-Content-Type-Options`, `X-Frame-Options`, and `Cross-Origin-Resource-Policy`.
- **IDOR Protection**: Verified participant and ownership validation across all controller endpoints.
- **Input Sanitization**: Whitelisted query parameters and strict schema-level type enforcement.
- **Immutable Audit Logging**: Tamper-proof logging for all governance, authentication, and bidding transactions.
