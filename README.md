# ShopOps — Clothing Seller Management & Order Operations Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-lightgrey.svg)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-18.3-cyan.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8.svg)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47a248.svg)](https://www.mongodb.com/)
[![Vitest](https://img.shields.io/badge/Tests-100%25%20Passing-brightgreen.svg)](https://vitest.dev/)

ShopOps is a high-performance, full-stack multi-tenant SaaS application built for modern apparel retailers, Instagram clothing sellers, WhatsApp-based merchants, boutique studios, and multi-channel fashion brands.

It solves the core operational challenges facing independent clothing businesses: **variant-level inventory tracking across sizes and colors**, **preventing overselling during flash drops**, **immutable historical snapshot pricing**, **streamlined thermal/A4 PDF packing slip generation**, **first-class 5-stage return and exchange workflows with warehouse quality inspection**, and **real-time customer lifetime value (LTV) analytics**.

---

## Architecture & System Design

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (React 18 + Vite + Tailwind)"]
        SPA["Single Page App (20 Operational Views)"]
        RQ["TanStack Query (Cache & State)"]
        API_CLIENT["Axios Client (x-business-id, Bearer JWT)"]
        SPA --> RQ --> API_CLIENT
    end

    subgraph Gateway ["HTTP Gateway & Express Middleware"]
        HELMET["Security Headers & Helmet"]
        CORS["CORS & Cookie Parser"]
        AUTH_MW["JWT Authentication Middleware"]
        TENANT_MW["Workspace & Tenant Isolation Middleware"]
        RBAC_MW["Role-Based Access Control (Owner, Manager, Order Staff, Inventory Staff)"]
        ZOD_MW["Zod Request Validation"]
        HELMET --> CORS --> AUTH_MW --> TENANT_MW --> RBAC_MW --> ZOD_MW
    end

    subgraph ServiceLayer ["Modular Monolith Domain Services"]
        AUTH_SVC["Auth & Workspace Service"]
        PROD_SVC["Product & Variant Catalog Service"]
        INV_SVC["Atomic Inventory & Ledger Service"]
        ORD_SVC["Order Processing & Snapshot Engine"]
        PAY_SVC["Payment & Refund Recomputation Service"]
        SHIP_SVC["Fulfillment & Dispatch Service"]
        RET_SVC["5-Stage Return & Exchange Service"]
        REP_SVC["MongoDB Analytics Aggregation Service"]
        PDF_SVC["PDFKit Packing Slip Generator"]
    end

    subgraph StorageLayer ["Data & Storage Layer (MongoDB)"]
        M_BUS["Businesses & Memberships"]
        M_PROD["Products & Variants (Size/Color)"]
        M_INV["Inventory Ledgers & Atomic Reservations"]
        M_ORD["Orders (Immutable Snapshots)"]
        M_PAY["Payments & Refunds"]
        M_SHIP["Shipments & Tracking"]
        M_RET["Return Requests & Inspection Logs"]
        M_CUST["Customers & Metrics (LTV, Return Rate)"]
    end

    API_CLIENT --> Gateway
    ZOD_MW --> ServiceLayer
    ServiceLayer --> StorageLayer
```

---

## Core Operational Invariants & Differentiators

### 1. True Multi-Tenancy & Workspace Partitioning
Every MongoDB collection includes a strict `businessId` foreign key with compound indexes `[businessId, ...]`. All requests require an `x-business-id` header validated against the authenticated user's active `BusinessMembership`. Data between distinct clothing brands is strictly isolated at the database query level.

### 2. Variant-Level Apparel Modeling
Apparel cannot be tracked simply by product title. ShopOps models every physical SKU at the specific **Color + Size** variant level (e.g., *Emerald Green / Medium*).
$$\text{availableStock} = \text{onHandStock} - \text{reservedStock}$$
- **On Hand**: Physical garments currently in the warehouse.
- **Reserved**: Stock allocated to active unpaid or unfulfilled orders.
- **Available**: Stock safely sellable without risk of overselling.

### 3. Concurrency-Safe Atomic Reservations
To prevent overselling during high-volume Instagram flash drops, order creation executes atomic MongoDB conditional operations:
```typescript
const updated = await ProductVariant.findOneAndUpdate(
  {
    _id: item.variantId,
    businessId,
    $expr: {
      $gte: [
        { $subtract: ["$onHandStock", "$reservedStock"] },
        item.quantity
      ]
    }
  },
  { $inc: { reservedStock: item.quantity } },
  { new: true }
);
if (!updated) {
  throw new BadRequestError(`Insufficient stock for SKU: ${item.sku}`);
}
```
If two customers attempt to purchase the final unit simultaneously, exactly one succeeds and the other receives an instant out-of-stock validation error without database corruption.

### 4. Monetary Calculations in Integer Cents / Paise
Floating-point arithmetic produces precision errors (e.g., `0.1 + 0.2 === 0.30000000000000004`). ShopOps stores all monetary values (prices, costs, discounts, tax, refunds) as integer cents/paise (e.g., ₹2,499.00 is stored as `249900`). All balance computations, split payments, and refunds are guaranteed decimal-safe.

### 5. Historical Snapshot Pricing & SKU Archival
Catalog prices change, products are renamed, and SKUs evolve. When an order is created, the order items snapshot the title, SKU, variant attributes, unit price, and cost price at that exact second. Future edits or deletions in the catalog never alter historical invoices or financial reports.

### 6. First-Class 5-Stage Return & Exchange Lifecycle
Returns in fashion are not mere status flags. ShopOps implements a validated state machine:
`REQUESTED` $\to$ `APPROVED` $\to$ `RECEIVED` $\to$ `INSPECTED` $\to$ `RESOLVED` (Refund or Exchange)
- **Warehouse Inspection**: During intake, staff evaluate the garment.
  - **Passed Inspection**: Automatically restocks variant `onHandStock` and creates an audit ledger entry (`RETURN_RESTOCK`).
  - **Failed Inspection**: Garment is routed to quarantined damaged inventory with damage notes, preventing defective items from being re-sold.
- **Exchanges**: Automatically creates a replacement exchange order linked directly to the parent order and updates customer lifetime stats.

---

## 20 Operational Views

| # | Operational View | Purpose & Features |
|---|------------------|-------------------|
| 1 | **Login & Registration** | Secure JWT authentication with 1-click test role logins (`Owner`, `Manager`, `Order Staff`, `Inventory Staff`). |
| 2 | **Workspace Onboarding** | Create and switch between multiple apparel brands/workspaces dynamically. |
| 3 | **Executive Dashboard** | Real-time KPIs (Total Revenue, Active Orders, Return Rate, Low Stock Alerts, Sales Channel Breakdown). |
| 4 | **Product Catalog** | Apparel catalog with category badges, price ranges, variant counts, quick duplicate, and CSV export. |
| 5 | **Product Editor** | Matrix variant generator across standard apparel sizes (XS to 3XL) and custom colors. |
| 6 | **Variant Stock Matrix** | Real-time stock levels (`onHandStock`, `reservedStock`, `availableStock`) with stock adjust modal. |
| 7 | **Inventory Ledger** | Immutable audit trail of every stock increase, decrease, reservation, and quarantine reason. |
| 8 | **Order Inbox** | Multi-channel order hub with instant channel filters (Instagram DM, WhatsApp, Website, In-Store). |
| 9 | **Create Order** | Rapid order builder with real-time customer search and visual variant stock availability selector. |
| 10 | **Order Detail & Packing Slip** | Detailed order breakdown, timeline audit, inline payment recorder, return initiator, and PDF slip streamer. |
| 11 | **Packing & Fulfillment Queue** | Visual picker/packer queue for order fulfillment teams with status progression. |
| 12 | **Warehouse Picking Sheet** | Consolidated picking list grouped by SKU and apparel variant for rapid warehouse collection. |
| 13 | **Shipping Management** | Courier dispatch tracking (BlueDart, Delhivery, DTDC), tracking numbers, and delivery status updates. |
| 14 | **Customer Directory** | Apparel CRM with search, channel badges, total orders, and lifetime value calculations. |
| 15 | **Customer Profile (360°)** | Complete customer timeline, order history, return frequency, and total spent. |
| 16 | **Payment Tracking** | Financial ledger of all captured payments, split payments, outstanding balances, and methods. |
| 17 | **Returns & Exchanges** | 5-stage lifecycle manager with warehouse intake inspection and return-to-stock automation. |
| 18 | **Refund Management** | High-security refund authorization view restricted strictly to `Owner` and `Manager` roles. |
| 19 | **Sales Analytics** | Interactive revenue charts, sales by channel, popular sizes, and return reason distributions. |
| 20 | **Team & Workspace Settings** | RBAC permission overview, team member management, and workspace preferences. |

---

## Demo Accounts & Seed Credentials

The application includes pre-configured demo users across all 4 system roles:

| Role | Email | Password | Allowed Permissions |
|------|-------|----------|---------------------|
| **Owner** | `owner@shopops.com` | `password123` | Full administrative control, team invites, catalog edits, stock overrides, refunds, financials. |
| **Manager** | `manager@shopops.com` | `password123` | Order operations, shipping, payments, refund approvals, catalog management, inventory adjustments. |
| **Order Staff** | `orders@shopops.com` | `password123` | Order creation, packing, shipping, customer management. *(Blocked from approving refunds or stock audits)* |
| **Inventory Staff** | `inventory@shopops.com` | `password123` | Stock intake, variant adjustments, warehouse picking, quality inspection. *(Blocked from financial refunds)* |

---

## Getting Started

### Prerequisites
- **Node.js**: v20 or higher
- **MongoDB**: v6.0 or higher running locally on `localhost:27017` (or via Docker Compose)

### 1. Installation
Clone the repository and install all dependencies for the root, backend, and frontend:
```bash
git clone https://github.com/your-username/shopops.git
cd shopops
npm install
```

### 2. Environment Variables
ShopOps comes pre-configured with sensible local development defaults:
```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 3. Database Seeding
Populate MongoDB with realistic fashion products, variants, multi-channel orders, customers, and shipments:
```bash
npm run seed
```
This generates:
- 31 apparel products across 7 fashion categories
- 248 size and color variants with realistic stock matrices
- 10 customer profiles with multi-channel purchase histories
- Multi-channel orders (Instagram DM, WhatsApp, Website, In-Store)
- Return and exchange requests with inspection notes

### 4. Running the Development Servers
Start both backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

### 5. Running the Test Suite
Execute the automated test suite powered by Vitest:
```bash
npm test
```
The test suite validates:
1. **Tenant Isolation**: Verifies that workspace records are strictly partitioned and cannot leak across businesses.
2. **RBAC Security**: Enforces that unauthorized roles (`Order Staff`) cannot approve refunds.
3. **Atomic Stock Reservations**: Verifies accurate calculation of `availableStock = onHandStock - reservedStock`.
4. **Concurrent Overselling Prevention**: Proves that concurrent order attempts exceeding stock fail gracefully.
5. **16-Step End-to-End Operational Lifecycle**: Simulates product creation $\to$ initial stock ledger $\to$ Instagram customer $\to$ order reservation $\to$ partial payment $\to$ dispatch $\to$ delivery $\to$ return request $\to$ warehouse inspection $\to$ exchange order creation $\to$ customer LTV update.

---

## Production Build & Docker Deployment

### Local Production Build
```bash
npm run build
```

### Run with Docker Compose
To launch the entire platform (MongoDB + Backend API + Nginx Frontend) in isolated Docker containers:
```bash
docker compose up --build
```
- **Web App**: `http://localhost:3000`
- **REST API**: `http://localhost:5000/api/v1`
- **Interactive Swagger Docs**: `http://localhost:5000/api-docs`

---

## API Documentation & OpenAPI Specification

ShopOps provides an interactive Swagger UI API playground:
- **Interactive Swagger UI**: Visit `http://localhost:5000/api-docs` when running the backend.
- **OpenAPI 3.0 Specification**: Available in [backend/src/docs/openapi.yaml](file:///Users/ashishgupta/Desktop/clothing%20management%20system/backend/src/docs/openapi.yaml).

### Key Endpoints Overview

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| `POST` | `/api/v1/auth/login` | Authenticate and obtain JWT token | No |
| `GET` | `/api/v1/workspaces` | List accessible business workspaces | Yes |
| `GET` | `/api/v1/products` | Search catalog with size/color variants | Yes |
| `POST` | `/api/v1/products` | Create product with variant matrix | Yes (`Owner`, `Manager`) |
| `GET` | `/api/v1/products/csv/export` | Stream full catalog CSV | Yes |
| `POST` | `/api/v1/products/csv/import` | Bulk import products from CSV | Yes (`Owner`, `Manager`) |
| `GET` | `/api/v1/inventory/variants` | Live stock matrix (on-hand, reserved, available) | Yes |
| `POST` | `/api/v1/inventory/adjust` | Adjust stock with mandatory audit reason | Yes (`Owner`, `Manager`, `Inventory`) |
| `GET` | `/api/v1/inventory/ledger` | Query stock movement audit ledger | Yes |
| `GET` | `/api/v1/orders` | Query orders with status and channel filters | Yes |
| `POST` | `/api/v1/orders` | Create order with atomic stock reservation | Yes |
| `GET` | `/api/v1/orders/:id/packing-slip` | Stream PDF thermal/A4 packing slip | Yes |
| `POST` | `/api/v1/payments/order/:orderId` | Record payment / split payment | Yes |
| `POST` | `/api/v1/payments/order/:orderId/refund` | Authorize refund | Yes (`Owner`, `Manager`) |
| `POST` | `/api/v1/shipping/order/:orderId` | Generate shipment & tracking ID | Yes |
| `POST` | `/api/v1/returns` | Initiate 5-stage return/exchange | Yes |
| `PATCH` | `/api/v1/returns/:id/inspect` | Warehouse inspection (Pass/Fail) | Yes (`Owner`, `Manager`, `Inventory`) |
| `GET` | `/api/v1/reports/dashboard` | Aggregated executive KPIs | Yes |

---

## Technology Stack

- **Runtime & Language**: Node.js v20, TypeScript 5.7
- **Backend Framework**: Express 4.21, Helmet, CORS, Morgan
- **Database & ODM**: MongoDB 7.0, Mongoose 8.9
- **Validation & Parsing**: Zod 3.24, PapaParse, JSON2CSV
- **Document Generation**: PDFKit 0.16 (Vector packing slips)
- **API Documentation**: Swagger UI Express, YAMLJS (OpenAPI 3.0)
- **Frontend Framework**: React 18.3, Vite 6.0
- **Routing & State**: React Router 7, TanStack Query v5
- **UI & Styling**: Tailwind CSS 3.4, Lucide React icons, Recharts
- **Testing Engine**: Vitest 3.0, Supertest 7.0, MongoDB Memory Server
- **Containerization**: Docker, Docker Compose, Nginx Alpine

---

## License
MIT License. Built for clothing sellers and modern apparel operations.
