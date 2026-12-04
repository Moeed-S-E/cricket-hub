# cricket-hub

A modern, full-stack e-commerce platform for cricket equipment built with Express.js, Prisma ORM, PostgreSQL, and React (Vite + TailwindCSS).

## ✨ Features

### Backend
- **RESTful API** built with Express.js and Prisma ORM
- **PostgreSQL** database with comprehensive schema (users, products, orders, cart, wishlist, reviews)
- **JWT Authentication** with role-based authorization (customer/admin)
- **Admin Dashboard** API endpoints for order management, product CRUD, user moderation, reviews
- **Full CRUD** for products, categories, brands with slug-based routing
- **Image Management** using Prisma relations (ProductImage model)
- **Order Status Workflow** (Pending → Processing → Shipped → Delivered)
- **Payment Methods** support (COD, CARD)

### Frontend
- **React 19** with **Vite** for blazing-fast HMR
- **TailwindCSS 4** custom design system (`storefront-` color tokens)
- **Redux Toolkit** for global state (auth, cart, wishlist, products)
- **React Router** with lazy-loaded pages
- **Protected Routes** for authenticated users and admin-only pages
- **Responsive UI** with mobile drawer filters, loading skeletons
- **Product Filtering** by category, brand, price, size, rating, stock status
- **Pagination** for products and orders
- **Cart & Wishlist** functionality
- **Checkout Flow** with address management
- **Order Tracking** with status history timeline

---

## 🚀 Recent Enhancements

### **1. Expanded Product Catalog (24 Products)**
- **Seed file upgraded** with 30 cricket products across 10 categories (aligned with the CricketWeapon reference store):
  - 🏏 **Bats** (5) — Kookaburra Kahuna Pro, Gray-Nicolls Classic Scoop, CA Plus 15000, SG Sunny Tonny Kashmir, Gray-Nicolls Legend Limited Edition (Out of Stock)
  - 🎯 **Balls** (3) — Kookaburra Turf Red, SG Test White, SS Pink Dukes
  - 🛡️ **Batting Pads** (2) — SS Test Opener, SG RSD Extreme
  - 🧤 **Batting Gloves** (2) — Gunn & Moore Prima 808, Kookaburra Pro 4.0
  - ⛑️ **Helmets** (2) — Masuri C-Line Titanium, SG Optipro
  - 👕 **Clothing** (3) — Adidas Pro T20, CA Sports Pro Elite, SG Test Whites
  - 👟 **Shoes** (3) — Adidas Howzat Full-Spike, CA Sports Rubber Stud Turf, SS TON Championship
  - 🧰 **Cricket Kits** (3) — SG Complete Senior, SS Junior, CA Sports Club
  - 🏏 **Stumps** (3) — Kookaburra Wooden, SG Spring-Back, SS Heavy-Duty
  - 🎒 **Bags** (3) — Kookaburra Pro Wheelie 2.0, CA Sports Pro Duffle, SS Elite Premium Trolley
- **Real Unsplash image URLs** for products, categories, and brand logos
- **Rich seed data** including `averageRating`, `reviewCount`, `soldCount` for realistic product rankings

### **2. Enhanced HomePage**
- **Hero Section** with animated gradient backgrounds and quick-stat chips
- **New Arrivals** section (8 latest products)
- **Best Sellers** section (horizontal BestSellerCard list from `sort=popular`)
- **Top Rated** section (2-column grid from `sort=top_rated`)
- **Shop by Category** grid (8 categories with imageUrl)
- **Trusted Brands** strip (8 brands with logo images)
- **Trust Strip** with icons (Free Delivery, Secure Payments, Easy Returns, Genuine Gear)
- **CTA Banner** with call-to-action button

### **3. Enhanced Footer**
- **5-column grid** layout (Brand, Shop, Brands, Account, Company)
- **Brand column** with tagline, trust badges, contact info
- **Quick links** to all categories, brands, account pages, and company info
- **Social icons** (Instagram, Facebook, Twitter/X, YouTube)
- **Payment methods strip** (Visa, Mastercard, JazzCash, EasyPaisa, COD)
- **Copyright notice** with current year

### **4. ProductCard Image Fix**
- Safely extracts `image.url` from Prisma relation objects `{url, altText, isPrimary, sortOrder}`
- Handles both string URLs and image objects via `typeof` check

---

## 🛠️ Installation & Setup

### Prerequisites
- **Node.js** 18+ (or Bun runtime)
- **PostgreSQL** database

### Backend Setup
```bash
cd server
npm install  # or bun install

# Configure .env
cp .env.example .env
# Edit .env and set:
#   DATABASE_URL="postgresql://user:password@localhost:5432/crickethub"
#   JWT_SECRET="your-secret-key"
#   CLIENT_URL="http://localhost:5173"

# Run migrations
npx prisma migrate dev

# Seed database with 24 products
npm run db:seed

# Start server (default: http://localhost:5000)
npm run dev
```

### Frontend Setup
```bash
cd client
npm install  # or bun install

# Start Vite dev server (default: http://localhost:5173)
npm run dev
```

---

## 📂 Project Structure

```
cricket-hub/
├── server/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   ├── seed.js                # Seed 24 products + 8 categories + 8 brands
│   │   └── migrations/
│   ├── src/
│   │   ├── modules/               # Feature modules (auth, products, cart, orders, admin, etc.)
│   │   ├── middlewares/           # Auth, validation, rate-limiting, error handling
│   │   ├── utils/                 # Helpers (slugify, pricing, ApiError, asyncHandler)
│   │   ├── routes/index.js        # Main API routes
│   │   ├── app.js                 # Express app setup
│   │   └── server.js              # Server entry point
│   └── package.json
│
└── client/
    ├── src/
    │   ├── pages/                 # HomePage, ProductsPage, ProductDetailPage, CartPage, CheckoutPage, OrdersPage, etc.
    │   ├── components/            # Navbar, Footer, ProductCard, ProtectedRoute, AdminRoute
    │   ├── store/                 # Redux slices (authSlice, cartSlice, productSlice, wishlistSlice)
    │   ├── lib/api.js             # Axios instance with auth interceptors
    │   ├── App.jsx                # Route definitions
    │   └── main.jsx               # React entry point
    ├── public/
    └── package.json
```

---

## 🎨 Design System

TailwindCSS custom color tokens defined in `index.css`:

```css
--storefront-ink:        #1a1a1a    /* primary text, dark backgrounds */
--storefront-charcoal:   #2c2c2c    /* secondary text */
--storefront-muted:      #6b7280    /* muted/disabled text */
--storefront-border:     #d1d5db    /* borders, dividers */
--storefront-subtle:     #f3f4f6    /* subtle backgrounds */
--storefront-surface:    #ffffff    /* cards, panels */
--storefront-sale:       #dc2626    /* accent, sale badges, CTAs */
--storefront-danger:     #b91c1c    /* hover states, destructive actions */
```

---

## 🔐 Seed Credentials

After running `npm run db:seed`, login with:

**Admin:**
- Email: `admin@crickethub.pk`
- Password: `Admin@1234`

**Customers:**
- Email: `customer@crickethub.pk` / Password: `Customer@1234`
- Email: `zainab@crickethub.pk` / Password: `Customer@1234`

---

## 📋 API Endpoints Overview

### Public
- `GET /api/v1/categories` — List all categories
- `GET /api/v1/brands` — List all brands
- `GET /api/v1/products?sort=newest&limit=10` — Search & filter products
- `GET /api/v1/products/:slug` — Single product detail

### Auth (Protected)
- `POST /api/v1/auth/register` — Create account
- `POST /api/v1/auth/login` — Login
- `GET /api/v1/auth/me` — Current user profile
- `POST /api/v1/auth/logout` — Logout

### Cart (Protected)
- `GET /api/v1/cart` — Get cart
- `POST /api/v1/cart` — Add to cart
- `PATCH /api/v1/cart/:id` — Update cart item
- `DELETE /api/v1/cart/:id` — Remove from cart

### Orders (Protected)
- `POST /api/v1/orders` — Create order (checkout)
- `GET /api/v1/orders` — List user orders
- `GET /api/v1/orders/:id` — Order detail

### Admin (Admin only)
- `GET /api/v1/admin/dashboard` — Dashboard stats (revenue, orders, users, low-stock)
- `GET /api/v1/admin/orders` — List all orders
- `PATCH /api/v1/admin/orders/:id/status` — Update order status
- `GET /api/v1/admin/users` — List users
- `PATCH /api/v1/admin/users/:id` — Block/unblock user, change role
- `POST /api/v1/admin/products` — Create product
- `PATCH /api/v1/admin/products/:id` — Update product
- `DELETE /api/v1/admin/products/:id` — Delete product
- `GET /api/v1/admin/reviews` — Moderation queue

---

## 🧪 Testing

Backend includes a comprehensive test suite:

```bash
cd server
npm test  # runs tests/*.test.js
```

---

## 🚀 Deployment

**Backend:**
- Deploy to Render, Railway, Fly.io, or AWS with PostgreSQL addon
- Set `DATABASE_URL` and `JWT_SECRET` env vars

**Frontend:**
- Deploy to Vercel, Netlify, or Cloudflare Pages
- Set `VITE_API_BASE_URL` env var to your backend URL

---

## 🤝 Contributing

Contributions are welcome! Please open an issue or PR.

---

## 📜 License

ISC

---

Built with ❤️ for cricket lovers and developers who ship fast.
