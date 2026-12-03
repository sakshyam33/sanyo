# Sanyo

Sanyo is a complete demo stationery store: a warm, responsive React
storefront, a Django REST API, and a custom studio-admin dashboard for products,
orders, inventory, customers and sales analytics. Payments are simulated — no
real card is ever charged.

## What is included

**Storefront**

- Home page with hero collage, collections, featured shelf, bestsellers and
  newsletter signup.
- Category browsing, product search, price/stock/featured filters, sorting,
  pagination and shareable URL state.
- Product pages with gallery, stock-aware quantity picker, wishlist, specs and
  related products.
- Guest and signed-in carts, stock-limited quantity controls, free-shipping
  progress and a slide-out cart drawer.
- Checkout with saved addresses, contact/shipping form, mock card or cash on
  delivery, server-calculated totals and an order confirmation page.
- Accounts: registration, login/logout, profile, password change, addresses,
  wishlist, order history, order detail/timeline and cancellation.
- Responsive layouts, accessible labels, loading/empty/error states and subtle
  motion.

**Studio admin** (`/admin`, custom React dashboard — not the Django admin)

- KPI dashboard with sales chart, low-stock list, inventory by collection,
  recent orders, bestsellers and order-status mix.
- Product catalogue: create, edit, archive/status changes, image upload,
  search/filter/sort and delete.
- Collection management: create, edit, reorder, activate/deactivate and
  protected deletion.
- Inventory: stock levels, low/out-of-stock filters, full transaction ledger
  and a manual adjustment modal.
- Orders: queue filters, detail view, allowed status transitions and timeline.
- Sales analytics: date range, daily/weekly/monthly series, revenue, orders,
  units, average order, top products, collection revenue, payment mix, CSV
  exports.
- Customers: lifetime spend, order counts and search.

## Tech stack

| Layer | Choices |
| --- | --- |
| Backend | Python 3.14, Django 6.1, Django REST Framework 3.18 |
| Auth | SimpleJWT (access + refresh, blacklist on logout) |
| Database | PostgreSQL 18 in this workspace; SQLite fallback via env |
| Frontend | React 19, TypeScript 7, Vite 8, Tailwind CSS 4 |
| Routing / HTTP | React Router 7, Axios |
| UI / charts | Lucide icons, Recharts, Sonner |
| Images | Local CC0/BY demo photos; see `CREDITS.md` |

## Project structure

```text
.
├── backend/
│   ├── accounts/        # custom User, profiles, addresses, auth views
│   ├── adminpanel/      # dashboard + sales analytics endpoints
│   ├── cart/            # guest/user carts, merge, totals
│   ├── catalog/         # categories, products, images, wishlist, seed_demo
│   ├── config/          # settings, root URLs, API URLs, pagination, permissions
│   ├── inventory/       # stock levels, adjustments, transaction ledger
│   ├── orders/          # checkout, order lifecycle, stock deduction/restore
│   ├── tests/           # 56 API/integration tests
│   ├── media/           # seeded product/category images (generated, gitignored)
│   └── manage.py
├── frontend/
│   └── src/
│       ├── components/  # shared UI, header/footer, cart drawer, guards
│       ├── contexts/    # auth, cart, categories, wishlist
│       ├── layouts/     # customer, account, admin shells
│       ├── pages/       # storefront, account and admin pages
│       ├── services/    # typed Axios service modules
│       └── types/       # shared API types
├── venv/                # project-local Python environment
├── .env.example
├── requirements.txt
└── CREDITS.md
```

## Quick start

### 1. Prerequisites

- Python 3.12+ (the workspace uses 3.14)
- Node.js 20+ and npm
- PostgreSQL 14+ (optional; SQLite works for a quick demo)

### 2. Environment

```bash
cp .env.example .env
```

Generate a secret and put it in `DJANGO_SECRET_KEY`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(64))"
```

Set the database values in `.env`. To use SQLite instead, set
`DB_ENGINE=sqlite` and skip the PostgreSQL steps. Keep
`DB_CONN_MAX_AGE=0` for local development unless you have sized the database
connection pool.

### 3. Python environment and database

From the project root:

```bash
python3 -m venv venv
venv/bin/pip install -r requirements.txt

# PostgreSQL example (adjust host/port/user to match .env):
createdb -h 127.0.0.1 -p 5432 -U papernest papernest

venv/bin/python backend/manage.py migrate
venv/bin/python backend/manage.py seed_demo
```

`seed_demo` is idempotent for catalog data. It creates 7 collections, 30
products, 3 customers, the demo admin, addresses and (on the first run) 13
orders with inventory ledger history. Pass `--no-orders` to skip order history.

This workspace runs a project-local PostgreSQL cluster on port `5433` with its
socket in `/tmp/papernest-pg`. The database name, role and socket keep the
original `papernest` identifiers so the existing dataset keeps working; they
are internal and unrelated to the storefront branding.

If that cluster is stopped:

```bash
mkdir -p /tmp/papernest-pg
/usr/lib/postgresql/18/bin/pg_ctl \
  -D .pgdata \
  -o "-p 5433 -k /tmp/papernest-pg" \
  -l .pgdata/server.log start
```

### 4. Run the servers

Terminal 1 — API:

```bash
venv/bin/python backend/manage.py runserver 127.0.0.1:8000
```

Terminal 2 — frontend:

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>. Vite proxies `/api` and `/media` to Django on
port 8000.

Production-style frontend build:

```bash
cd frontend
npm run build
npm run preview
```

The Django admin remains available at `/django-admin/` for database-level
inspection, but all day-to-day studio workflows live in the React `/admin`
dashboard.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Studio admin | `admin@sanyo.com` | `Admin@12345` |
| Customer | `customer@sanyo.com` | `Customer@12345` |

The login screen has one-click buttons that fill either demo account. Other
seeded customers are `noah@example.com` and `aisha@example.com`; their
passwords are generated by the seed command and are not needed for the demo.

## Tests and checks

```bash
# Backend API/integration suite (PostgreSQL)
venv/bin/python backend/manage.py test tests -v 2

# Django configuration and migration drift
venv/bin/python backend/manage.py check
venv/bin/python backend/manage.py makemigrations --check --dry-run

# Frontend type-check + production build
cd frontend && npm run build

# Frontend lint (warnings are non-blocking)
cd frontend && npm run lint
```

Latest run: **56 backend tests pass**, Django checks pass, no missing
migrations, and the Vite production build succeeds. The frontend was also
exercised in Chromium through the customer and admin flows listed below.

## API overview

All endpoints are under `/api/`. JSON is used throughout. Authenticated
requests send `Authorization: Bearer <access>`. Guest carts send
`X-Cart-Token: <uuid>`.

### Auth and accounts

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register/` | Public | Create a customer account |
| POST | `/auth/login/` | Public | Obtain access + refresh JWTs |
| POST | `/auth/refresh/` | Public | Refresh an access token |
| POST | `/auth/logout/` | Customer | Blacklist the refresh token |
| GET/PATCH | `/auth/me/` | Customer | Read/update profile |
| POST | `/auth/change-password/` | Customer | Change password |
| GET/POST | `/auth/addresses/` | Customer | List/create addresses |
| PATCH/DELETE | `/auth/addresses/{id}/` | Customer | Update/delete own address |
| POST | `/newsletter/` | Public | Idempotent newsletter signup |

### Catalog and wishlist

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/products/` | Public | Active products; see filters below |
| GET | `/products/{slug}/` | Public | Product detail + related products |
| GET | `/categories/` | Public | Active collections with product counts |
| GET | `/categories/{slug}/` | Public | Collection detail |
| GET | `/wishlist/` | Customer | Saved products |
| POST | `/wishlist/` | Customer | Save `{product_id}` |
| DELETE | `/wishlist/{product_id}/` | Customer | Remove saved product |

Product list query parameters: `search`, `category` (id or slug), `min_price`,
`max_price`, `in_stock`, `stock_status` (`in_stock|low_stock|out_of_stock`),
`featured`, `sort` or `ordering`
(`newest|popular|price|-price|name|-name`), `page`, `page_size`.

### Cart and checkout

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| GET/DELETE | `/cart/` | Guest or customer | Read/clear current cart |
| POST | `/cart/items/` | Guest or customer | Add `{product_id, quantity}` |
| PATCH/DELETE | `/cart/items/{id}/` | Guest or customer | Change quantity/remove |
| POST | `/cart/merge/` | Customer | Merge guest cart `{guest_token}` |
| GET/POST | `/orders/` | Customer | List orders / place an order |
| GET | `/orders/{order_number}/` | Customer | Own order detail |
| POST | `/orders/{order_number}/cancel/` | Customer | Cancel pending/confirmed |

Checkout totals are calculated on the server. Standard shipping is `$6.95`;
orders of `$75` or more ship free; tax is `$0.00` in this demo. Card payments
are marked paid immediately but are never processed. Cash on delivery starts
with payment pending.

### Studio admin

Every endpoint below requires `role=admin`; customer JWTs receive `403`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/admin/dashboard/` | KPIs, 14-day series, alerts, recent data |
| GET | `/admin/sales/?period=day&start=YYYY-MM-DD&end=YYYY-MM-DD` | Sales analytics (`day|week|month`) |
| GET | `/admin/customers/?search=&page=` | Customer directory |
| GET | `/admin/products/?search=&status=&category=&stock=&ordering=` | Product admin list |
| POST | `/admin/products/` | Create product (+ optional initial stock) |
| GET/PATCH/DELETE | `/admin/products/{id}/` | Product detail/update/delete |
| GET/POST | `/admin/categories/` | Collection list/create |
| GET/PATCH/DELETE | `/admin/categories/{id}/` | Collection detail/update/delete |
| GET | `/admin/inventory/?stock_status=&category=&search=` | Stock levels |
| GET | `/admin/inventory/summary/` | Units, low/out counts, inventory value |
| GET | `/admin/inventory/transactions/?type=&product=&search=` | Ledger |
| POST | `/admin/inventory/{product_id}/adjust/` | Manual stock movement |
| GET | `/admin/orders/?status=&payment_status=&search=` | Order queue |
| GET | `/admin/orders/{order_number}/` | Order detail |
| PATCH | `/admin/orders/{order_number}/status/` | Allowed status transition |

Admin product writes accept multipart form data, including `image_upload`.
`stock_quantity` is read-only outside the inventory endpoints: editing a
product never changes stock silently. New products may pass `initial_stock`,
which writes an `initial stock on product creation` ledger row.

## Data model

- **User** — email login, hashed password, `role` (`customer|admin`),
  `is_staff`/`is_superuser`, optional phone/full name.
- **CustomerProfile** — birth date, newsletter opt-in, avatar.
- **Address** — per-user shipping address with a single default.
- **NewsletterSubscriber** — unique email, active flag.
- **Category** — name, slug, description, image, active flag, sort order.
- **Product** — unique slug/SKU, brand, category, prices (`Decimal`), stock,
  minimum stock, status, featured flag, specifications, `sold_count`.
- **ProductImage** — ordered gallery images with one primary image.
- **WishlistItem** — unique user/product pair.
- **Cart / CartItem** — one cart per user or guest token; unique cart/product
  pair; quantities are validated against live stock.
- **Order / OrderItem** — immutable product name/SKU/price snapshots, shipping
  address, payment/status fields, `stock_deducted` and `stock_restored` guards.
- **OrderStatusHistory** — status, optional note, actor and timestamp.
- **InventoryTransaction** — product name/SKU snapshot, previous quantity,
  signed delta, new quantity, movement type, reason, actor, optional order and
  timestamp. Product deletion sets the FK to null so the audit trail survives.

## Inventory rules

1. Stock is deducted only when an order is placed, inside a database
   transaction with `select_for_update()` row locks on the cart and products.
2. If any line has insufficient stock, the whole checkout fails and no order is
   created.
3. Cancellation restores stock once, guarded by `stock_restored`; cancellation
   also decrements `sold_count` so sales analytics stay consistent.
4. Manual adjustments (`stock_received`, `damaged`, `returned`,
   `manual_correction`) require a non-zero integer delta and a reason of at
   least 3 characters. Negative resulting stock is rejected.
5. Every stock change — sale, cancellation restoration, initial product stock
   and manual adjustment — writes a ledger row with previous quantity, delta,
   new quantity, type, reason, actor and timestamp.
6. Inventory summaries and sales figures are computed from the database, not
   from client-supplied totals.

Allowed order transitions:

```text
pending    → confirmed | cancelled
confirmed  → processing | cancelled
processing → shipped | cancelled
shipped    → delivered
delivered  → (terminal)
cancelled  → (terminal)
```

Customers may cancel only `pending` or `confirmed` orders. Admins may cancel up
to `processing`. `delivered` and `cancelled` are terminal.

## Security notes

- Passwords use Django's hashers; the API never returns password hashes.
- JWT access tokens are held in memory; refresh tokens are stored in
  `localStorage` for this demo. Logout blacklists the refresh token.
- Admin APIs use an `IsAdminRole` permission and are covered by tests that
  assert customers/anonymous users receive `403`/`401`.
- Object access is scoped: customers can only read/cancel their own orders and
  addresses; wishlist and cart rows are filtered by user or guest token.
- Input validation covers registration, passwords, addresses, quantities,
  prices, SKUs, stock deltas, status transitions and date ranges.
- CORS and CSRF trusted origins come from environment variables. Secrets live
  in `.env`, which is gitignored; `.env.example` documents every variable.
- Production hardening (secure cookies, HSTS-friendly proxy header, nosniff,
  frame denial) activates when `DJANGO_DEBUG=False`.

## Verification performed

Tested in this workspace:

- 56 backend tests, including auth/RBAC, catalog filters, guest/user carts,
  cart merge, stock-limited checkout, order cancellation and restoration,
  inventory ledger/adjustments, low-stock filters, SKU uniqueness, admin CRUD,
  protected category deletion and sales analytics.
- A 10-request concurrent first-cart check on a fresh account: every request
  returned `200` and exactly one cart row was created.
- `manage.py check` and `makemigrations --check --dry-run`.
- `npm run build` (TypeScript + Vite production build) and `npm run lint`
  (warnings only).
- Chromium walkthrough: home, shop search/filter/sort, product detail, add to
  cart, guest cart, login, checkout with mock card, confirmation, account
  profile/orders/addresses/wishlist, customer cancellation, RBAC redirect from
  `/admin`, admin dashboard, product create/edit/delete, collection
  create/delete, inventory adjustment and ledger, order confirmation/timeline,
  sales charts/CSV export and customer directory.
- Responsive spot checks at 390×844 for the home page, shop and admin
  dashboard, including the admin mobile drawer.

Not covered by automated tests:

- Real payment processing, email delivery and carrier tracking (all mocked).
- Cross-browser visual regression and screen-reader audits.
- Load/performance testing; the Vite bundle currently emits a >500 kB chunk
  warning because Recharts and the app ship in one chunk.

## Demo limitations

- Payments are mock-only; no card data leaves the browser.
- Emails use Django's console backend and are not delivered.
- Shipping is a flat demo rate; there is no tax or live carrier integration.
- Product photography is licensed stock or generated demo imagery; see
  `CREDITS.md`.
- The project is not containerized and has no production deployment config.
