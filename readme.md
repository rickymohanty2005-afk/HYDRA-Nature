# HYDRA Skincare (Hydra24n)

Full-stack e-commerce platform for the HYDRA skincare brand. It has a customer storefront, a blog, careers, online payments, courier integration, an admin dashboard with warehouse stock management, and a sales portal for physical stores.

- **Live site:** https://hydra24n.com
- **Frontend:** React + Vite (deployed on Vercel)
- **Backend:** Express + MongoDB (deployed on Render)

---

## Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 18, TypeScript, Vite 5, Tailwind CSS 3, Redux Toolkit, React Router 6, React Hook Form + Zod, Axios, Lucide icons, react-hot-toast |
| Backend  | Node.js 22, Express 4, TypeScript, Mongoose 8, JWT (cookie + Bearer), bcryptjs, Helmet, express-rate-limit, Multer |
| Services | MongoDB, Razorpay (payments + webhooks), Shiprocket (shipping + tracking), Cloudinary (image hosting) |
| Hosting  | Vercel (client), Render (server, see `render.yaml`) |

---

## Project Structure

```
hydra-skincare/
├── client/                 # React storefront + admin panel
│   ├── public/             # Static images, PDFs, manifest, _redirects
│   ├── scripts/            # One-off helpers (image optimisation, dark-mode class generator)
│   ├── src/
│   │   ├── components/     # Navbar, Footer, policy pages, common UI (cart drawer, product card, route guards, error boundary)
│   │   ├── constants/      # Order status (mirrors the server)
│   │   ├── data/           # Static blog content
│   │   ├── layouts/        # RootLayout, AdminLayout
│   │   ├── pages/          # Storefront pages + pages/admin/*
│   │   ├── services/       # Axios API clients (one per resource)
│   │   ├── store/          # Redux slices: auth, cart, wishlist
│   │   ├── types/          # Shared TypeScript types
│   │   └── utils/          # Invoice generator, stock sync, Razorpay loader, theme, image URLs
│   ├── vercel.json
│   └── vite.config.ts
├── server/                 # Express REST API
│   ├── src/
│   │   ├── config/         # env, MongoDB, Cloudinary, Razorpay
│   │   ├── constants/      # Order lifecycle (source of truth)
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # auth (protect / authorize / optionalAuth), uploads, compression, errors
│   │   ├── models/         # Mongoose schemas
│   │   ├── routes/         # Express routers
│   │   ├── services/       # Order lifecycle jobs, Shiprocket client
│   │   ├── utils/          # Admin bootstrap, JWT helpers, ApiError, input escaping
│   │   └── app.ts          # App entry point
│   └── uploads/            # Local product/review image uploads (served at /uploads)
├── render.yaml             # Render blueprint for the API
└── vercel.json             # SPA rewrites (root-level deploy)
```

---

## Features

### Storefront
- Home page with hero carousel, shop with categories and subcategories, product detail pages (`/shop/:slug`) with up to 4 "key actives" (name, image, subtitle)
- Cart (drawer + page), wishlist, coupon codes, and checkout with **Razorpay** or **Cash on Delivery**
- Order history, order tracking (Shiprocket), downloadable invoices, and cancellation before shipping
- Product reviews with image uploads (shown after admin approval)
- User accounts: register/login, profile, saved addresses with a default address, change/forgot/reset password
- Combo packs: bundled products flagged `isCombo`, listing the items included in each set
- Innovation page (`/innovation`): ingredient-technology showcase linked to matching products
- Blog, About, Contact, and Careers (job listings + resume upload)
- Privacy, Terms, Shipping, and Returns policy pages
- WhatsApp chat button, light/dark theme, SEO/Open Graph metadata

### Admin Panel (`/admin`, admin role)
- Dashboard analytics (revenue counts paid orders only)
- Product management with multiple image/video uploads (up to 6 files, 50 MB each) and key actives
- Combo builder: create, edit, activate/deactivate, and delete combo packs
- Stock management (`/admin/stock`), in three panels:
  - **Online:** inventory levels, low-stock alerts, HSN codes, stock/expiry dates, and movement history
  - **Offline (warehouse):** stock in/out orders (factory, consumer, supplier, parlour), stock and party views, and warehouse ↔ online store transfers
  - **Sales / Store:** create a store with its Store No and sales manager login, dispatch warehouse stock to it, and open its dashboard
- Order management: status updates, payment sync, COD collection, Shiprocket shipment, AWB assignment, and pickup scheduling
- In-store visit invoices, taken from online or offline (warehouse) stock. Deleting an invoice that used online stock restores it
- Customers, coupons, reviews (approve/hide), careers, and job applications

> Stock data (warehouse products, offline orders, stock metadata and the movement ledger) is saved to MongoDB. The browser's `localStorage` is only a local cache of it.

### Sales Portal (`/admin/sales-portal`, sales manager or admin)
- A sales manager signs in at `/auth` and is taken to the dashboard of their own store. Other admin pages are not available to them
- Shows the store's dispatched, sold and available stock, plus its invoices and revenue
- Creating an invoice reduces that store's stock and downloads a PDF. Deleting it restores the stock
- Admins can view any store with `?storeId=<id>`

### Page Routes

| Path | Page | Access |
|------|------|--------|
| `/` | Home | Public |
| `/shop`, `/shop/:slug` | Shop, product details | Public |
| `/about`, `/innovation`, `/contact`, `/career` | About, Innovation, Contact, Careers | Public |
| `/blog`, `/blog/:slug` | Blog list, blog post | Public |
| `/auth`, `/cart` | Login/register, cart | Public |
| `/privacy`, `/terms`, `/shipping`, `/returns` | Policy pages | Public |
| `/wishlist`, `/checkout`, `/profile` | Wishlist, checkout, profile | Logged in |
| `/orders`, `/orders/:id` | Order history, order tracking | Logged in |
| `/admin` | Dashboard | Admin |
| `/admin/products`, `/admin/comboadd`, `/admin/stock` | Products, combos, stock | Admin |
| `/admin/orders`, `/admin/visit-invoices` | Online orders, in-store invoices | Admin |
| `/admin/sales-portal` | Store sales dashboard | Sales manager, Admin |
| `/admin/customers`, `/admin/coupons`, `/admin/reviews`, `/admin/careers` | Customers, coupons, reviews, careers | Admin |

### Order Lifecycle
```
placed → confirmed → processing → shipped → delivered
   └──────────┴────────────┴──→ cancelled   (only before "shipped")
```
Payment statuses: `pending`, `paid`, `failed`, `refunded`.
Unpaid online orders hold their stock for `PAYMENT_WINDOW_MINUTES` (default 1440 = 24 h). A background job cancels them automatically after that.
The lifecycle is defined in `server/src/constants/orderStatus.ts` and mirrored in `client/src/constants/orderStatus.ts`. **Keep both files in sync.**

---

## Data Models

All models live in `server/src/models/` and have `createdAt` / `updatedAt` timestamps.

| Model | Key fields |
|-------|------------|
| **User** | `name`, `email` (unique), `password` (hashed, hidden by default), `role` (`customer` \| `admin` \| `sales_manager`), `assignedStoreId` / `assignedStoreNo` / `assignedStoreName`, `phone`, `avatar`, `wishlist` → Product[], `addresses[]` (fullName, street, apartment, city, state, postalCode, country, phone, label, `isDefault`), `resetPasswordToken`, `resetPasswordExpire` |
| **Product** | `name`, `slug` (unique), `subtitle`, `description`, `price`, `originalPrice`, `discountPercentage`, `category`, `subcategory`, `tag`, `images` (1–6), `stock`, `rating`, `reviewCount`, `ingredients[]`, `keyBenefits[]`, `howToUse[]`, `size`, `skinType[]`, `keyActives[]` (max 4), `isBestSeller`, `isFeatured`, `isCombo`, `comboItems[]`, `isActive` |
| **Order** | `orderNumber` (unique), `user` → User, `items[]` (productId, name, price, quantity, image, size), `shippingAddress`, `paymentMethod` (`razorpay` \| `cod` \| `card`), `paymentStatus`, `paymentDetails` (Razorpay IDs, attempts, failure reason), `paymentExpiresAt`, `subtotal`, `shippingFee`, `discount`, `couponCode`, `tax`, `total`, `status`, `trackingNumber`, `trackingHistory[]`, `cancellation`, `refund`, `stockRestored`, `couponReleased`, `shiprocket` (order/shipment IDs, AWB, courier, ETD, pickup, activities), `notes` |
| **Review** | `product` → Product, `user` → User, `rating` (1–5), `title`, `comment`, `images[]`, `verifiedPurchase`, `isApproved` (default `false`) |
| **Coupon** | `code` (unique, uppercase), `discountType` (`percentage` \| `fixed`), `discountValue`, `minOrderValue`, `maxDiscount`, `maxUses`, `usageCount`, `expiresAt`, `isActive` |
| **Career** | `title`, `slug` (unique), `department`, `location`, `type` (`Full-time` \| `Part-time` \| `Remote` \| `Hybrid`), `experience`, `description`, `responsibilities[]`, `requirements[]`, `benefits[]`, `isActive` |
| **JobApplication** | `career` → Career, `jobTitle`, `fullName`, `email`, `phone`, `portfolioUrl`, `resumeUrl`, `coverLetter`, `status` (`Received` \| `Under Review` \| `Shortlisted` \| `Accepted` \| `Hired` \| `Rejected`) |
| **Contact** | `name`, `email`, `phone`, `subject`, `message`, `status` (`New` \| `Read` \| `Replied`) |
| **StoreVisitInvoice** | `invoiceNumber` (unique), `customerName`, `customerPhone`, `customerEmail`, `customerAddress`, `storeLocation`, `items[]` (product, name, sku, size, quantity, unitPrice, total), `subtotal`, `discountAmount`, `taxRate`, `taxAmount`, `totalAmount`, `paymentMethod` (`cash` \| `upi` \| `card` \| `netbanking`), `paymentStatus` (`paid` \| `pending`), `stockSource` (`ONLINE` \| `OFFLINE` \| `BOTH`), `notes`, `servedBy` → User, `servedByName` |
| **SalesStore** | `storeNo` (unique), `storeName`, `location`, `managerName`, `managerEmail` (unique), `managerPhone`, `managerUserId` → User, `isActive`, `inventory[]` (warehouse product, batch, price, dispatched / sold / available quantities) |
| **SalesStoreInvoice** | `invoiceNumber` (unique), `storeId` → SalesStore, customer details, `items[]`, `subtotal`, `discountAmount`, `taxRate`, `taxAmount`, `totalAmount`, `paymentMethod`, `paymentStatus`, `createdBy` → User |
| **WarehouseProduct** | `warehouseId` (unique), `onlineProductId` → Product, `name`, `category`, `size`, `hsn`, `batchNo`, `unitPrice`, `warehouseName`, `expiryDate` |
| **OfflineStockOrder** | `orderRef`, `direction` (`IN` \| `OUT`), `channel`, `orderMode` (`UNIT` \| `BULK`), `quantity`, party details, product details, amounts, `paymentMode`, `paymentStatus` (`PAID` \| `PENDING` \| `PARTIAL`), `invoiceNumber` |
| **StockMeta** | `productId` (unique), `hsn`, `stockDate`, `expiryDate`, `batchNo`, `reorderLevel`, `supplier`, `notes` |
| **StockLedger** | `productId`, `productName`, `type` (`IN` \| `OUT` \| `SET`), `quantity`, `previousStock`, `newStock`, `batchNo`, `date`, `note` |

---

## Getting Started

### Prerequisites
- Node.js **22.x**
- MongoDB (local or Atlas)
- Razorpay, Cloudinary, and Shiprocket accounts (test keys are fine for development)

### 1. Install dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure environment variables

Create `server/.env`:

```env
PORT=5012
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb://127.0.0.1:27017/hydra_skincare
JWT_SECRET=change_me_to_a_long_random_string
JWT_EXPIRES_IN=7d

ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change_me

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
# or a single URL instead of the three keys above:
# CLOUDINARY_URL=cloudinary://<key>:<secret>@<cloud_name>

SHIPROCKET_EMAIL=
SHIPROCKET_PASSWORD=
SHIPROCKET_BASE_URL=https://apiv2.shiprocket.in/v1/external
SHIPROCKET_WEBHOOK_SECRET=

PAYMENT_WINDOW_MINUTES=1440
```

Create `client/.env` (optional for local development):

```env
# Leave unset locally to use the Vite proxy (/api → http://localhost:5012)
# In production, point it at the deployed API:
# VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api
```

> **Important:** the Vite dev proxy forwards `/api` and `/uploads` to **port 5012** (see `client/vite.config.ts`). If you don't set `PORT`, the server starts on 5000 by default, so set `PORT=5012` or change the proxy target to match.

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | – | API port (default `5000`) |
| `NODE_ENV` | – | `development` / `production` |
| `CLIENT_URL` | ✅ prod | Comma-separated list of allowed CORS origins |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Secret used to sign auth tokens |
| `JWT_EXPIRES_IN` | – | Token lifetime (default `7d`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | ✅ | Admin account created at first boot if none exists |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | ✅ | Razorpay API keys |
| `RAZORPAY_WEBHOOK_SECRET` | – | Turns on `POST /api/orders/webhook/razorpay` |
| `CLOUDINARY_*` or `CLOUDINARY_URL` | ✅ | Image hosting |
| `SHIPROCKET_EMAIL` / `SHIPROCKET_PASSWORD` | – | Shipping integration |
| `SHIPROCKET_BASE_URL` | – | Shiprocket API base URL |
| `SHIPROCKET_WEBHOOK_SECRET` | – | Verifies Shiprocket webhook calls (required for them in production) |
| `PAYMENT_WINDOW_MINUTES` | – | Stock hold time for unpaid online orders (min 5, default 1440) |
| `VITE_API_BASE_URL` (client) | ✅ prod | API base URL (default `/api`) |

### 3. Run in development
```bash
# Terminal 1 – API
cd server
npm run dev          # or: npm run dev:watch  (auto-reload)

# Terminal 2 – Frontend
cd client
npm run dev          # http://localhost:5173
```

On start the server connects to MongoDB and begins listening. It then creates the admin user if none exists and migrates old order statuses in the background. The payment-expiry job starts 30 seconds later.

---

## Scripts

| Location | Command | Description |
|----------|---------|-------------|
| `server` | `npm run dev` | Run the API with `tsx` |
| `server` | `npm run dev:watch` | Run the API with auto-reload |
| `server` | `npm run build` | Compile TypeScript to `dist/` |
| `server` | `npm start` | Run the compiled build (`dist/app.js`) |
| `client` | `npm run dev` | Start the Vite dev server |
| `client` | `npm run build` | Type-check and build to `dist/` |
| `client` | `npm run preview` | Preview the production build |

---

## API Overview

Base URL: `/api`. Health check: `GET /health`.
🔒 = logged-in user. 🛡️ = admin only.

| Resource | Endpoints |
|----------|-----------|
| **Auth** `/api/auth` | `POST /register`, `POST /login`, `POST /logout`, `GET /me` 🔒, `PUT /profile` 🔒, `PUT /change-password` 🔒, `POST /forgot-password`, `POST /reset-password`, `POST /addresses` 🔒, `PUT·DELETE /addresses/:addressId` 🔒, `PATCH /addresses/:addressId/primary` 🔒 |
| **Products** `/api/products` | `GET /`, `GET /categories`, `GET /subcategories`, `GET /:idOrSlug`, `POST /` 🛡️, `PUT·DELETE /:id` 🛡️, `POST /upload` 🛡️, `POST /upload-multiple` 🛡️ |
| **Orders** `/api/orders` | `POST /razorpay` 🔒, `POST /cod` 🔒, `GET /my-orders` 🔒, `GET /:id` 🔒, `POST /:id/verify-payment` 🔒, `POST /:id/payment-failed` 🔒, `POST /:id/pay` 🔒, `PUT /:id/cancel` 🔒, `GET /:id/shiprocket/track` 🔒, `GET /:id/invoice` 🔒, `GET /` 🛡️, `PUT /:id/status` 🛡️, `POST /:id/sync-payment` 🛡️, `POST /:id/collect-cod` 🛡️, `POST /:id/shiprocket/{create,assign-awb,schedule-pickup}` 🛡️ |
| **Webhooks** | `POST /api/orders/webhook/razorpay`, `POST /api/orders/webhook/shiprocket`, `POST /api/orders/webhook/tracking-update`, `POST /api/shiprocket/webhook` |
| **Wishlist** `/api/wishlist` | `GET /` 🔒, `POST /` 🔒, `DELETE /:productId` 🔒 |
| **Reviews** `/api/reviews` | `GET /:productId`, `POST /:productId` 🔒, `POST /upload` 🔒, `DELETE /:id` 🔒, `GET /admin` 🛡️, `PATCH /:id/approve` 🛡️ |
| **Coupons** `/api/coupons` | `POST /validate`, `GET·POST /` 🛡️, `PUT·DELETE /:id` 🛡️ |
| **Careers** `/api/careers` | `GET /`, `GET /:slug`, `POST /upload-resume`, `POST /apply`, `POST /` 🛡️, `PUT·DELETE /:id` 🛡️, `GET /admin/applications` 🛡️, `PUT·DELETE /admin/applications/:id` 🛡️ |
| **Contact** `/api/contact` | `POST /`, `GET /` 🛡️, `PUT /:id/status` 🛡️ |
| **Admin** `/api/admin` 🛡️ | `GET /analytics`, `GET /customers`, `GET·POST /store-invoices`, `GET·DELETE /store-invoices/:id` |
| **Stock** `/api/admin/stock` 🛡️ | `GET /overview`, `POST /warehouse-products`, `POST /offline-orders`, `PATCH /offline-orders/:id/payment`, `DELETE /offline-orders/:id`, `DELETE /offline-orders/by-invoice/:invoiceNumber`, `PUT /meta/:productId`, `POST /ledger`, `POST /transfer`, `POST /link-online` |
| **Sales stores** `/api/admin/sales-stores` 🛡️ | `GET /`, `POST /`, `POST /:id/dispatch`, `DELETE /:id` (also deletes the manager's login) |
| **Sales portal** `/api/sales-portal` (sales manager or admin) | `GET /my-store`, `POST /invoices`, `DELETE /invoices/:id` |

`GET /api/products` supports these query filters: `search`, `category`, `subcategory`, `tag`, `minPrice`, `maxPrice`, `rating`, `inStock=true`, `featured=true`, `bestseller=true`, `combo=true`, `sort`, `page`, and `limit` (default 12). Admins can also pass `all=true` or `isActive` to include inactive products.

Authentication accepts either the auth cookie or an `Authorization: Bearer <token>` header. The client stores the token in `localStorage` under `hydra_token`.

---

## Deployment

### Backend on Render
`render.yaml` defines a Node web service with root directory `server`:
- Build: `npm install --include=dev && npm run build`
- Start: `npm start`
- Health check: `/health`

Set all secret variables (`MONGODB_URI`, `JWT_SECRET`, `ADMIN_*`, `RAZORPAY_*`, `CLOUDINARY_*`, `SHIPROCKET_*`) in the Render dashboard.

### Frontend on Vercel
- Root directory: `client`, build command `npm run build`, output directory `dist`
- Set `VITE_API_BASE_URL` to the Render API URL ending in `/api`
- `vercel.json` sends every route except `/api/*` and `/uploads/*` to `index.html` (SPA routing) and caches `/images` and `/assets` for one year

> Render's filesystem is temporary, so files saved to `server/uploads/` are lost on redeploy. Use Cloudinary for product images in production.

---

## Security Notes

- `server/src/config/env.ts` has **fallback default values** for `JWT_SECRET`, `ADMIN_PASSWORD`, and the Razorpay/Cloudinary keys. Always set real values in production. Otherwise tokens are signed with a publicly known secret and the admin account gets a known password.
- Never commit `.env` files (they are already listed in `.gitignore`).
- The API uses Helmet and CORS with an origin allow-list, and limits each IP to 1000 requests per 15 minutes under `/api`.
- Login, forgot-password and reset-password have a stricter limit: 30 requests per 15 minutes in production (200 otherwise).
- Product search and filter input is regex-escaped, order invoice HTML is escaped, and uploads are restricted to an allow-list of file types.
- In production the Shiprocket webhook is rejected (503) until `SHIPROCKET_WEBHOOK_SECRET` is set.
- Non-error `console.*` calls are removed from production client builds.

---

## License

ISC © Hydra Skincare
