# CricketHub REST API Documentation

Base URL: `http://localhost:5000/api/v1`

## Interactive Swagger UI
- **Swagger UI:** `http://localhost:5000/api-docs` (or `/api/v1/docs`)
- **OpenAPI 3.0 JSON:** `http://localhost:5000/api-docs.json` (or `/api/v1/docs.json`)

## Tech Stack
- **Runtime / Framework:** Node.js + Express 5 (`commonjs`)
- **ORM / Database:** Prisma ORM (`@prisma/client`) + PostgreSQL
- **Authentication:** JWT (`Bearer <token>` header or `token` HTTP-only cookie) + `bcrypt` password hashing
- **Validation:** Zod (`422 VALIDATION_ERROR` with per-field `details` for inline frontend validation)

## Standard Response Envelope
### Success
```json
{
  "success": true,
  "message": "Success",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 24,
    "totalPages": 2,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Only 3 unit(s) available in stock",
    "details": [
      { "location": "body", "field": "email", "message": "Please enter a valid email address" }
    ]
  }
}
```

## Demo Credentials (from `node prisma/seed.js`)
- **Admin:** `admin@crickethub.pk` / `Admin@1234`
- **Customer:** `customer@crickethub.pk` / `Customer@1234`

---

## Endpoints

### 1. Health
- `GET /api/v1/health` — Checks server & Prisma PostgreSQL connectivity.

### 2. Auth (`/api/v1/auth`) -> Redux `authSlice`
- `POST /api/v1/auth/register` — Body: `{ name, email, password, phone }` (role forced to `customer`).
- `POST /api/v1/auth/login` — Body: `{ email, password }`. Returns `{ user, token }` and sets cookie.
- `POST /api/v1/auth/logout` — Clears auth cookie.
- `GET /api/v1/auth/me` *(Protected)* — Returns authenticated `{ user }`.

### 3. Categories & Brands (`/api/v1/categories`, `/api/v1/brands`)
- `GET /api/v1/categories` / `GET /api/v1/categories/:idOrSlug` *(Public)*
- `POST /api/v1/categories`, `PATCH /api/v1/categories/:id`, `DELETE /api/v1/categories/:id` *(Admin)*
- `GET /api/v1/brands` / `GET /api/v1/brands/:idOrSlug` *(Public)*
- `POST /api/v1/brands`, `PATCH /api/v1/brands/:id`, `DELETE /api/v1/brands/:id` *(Admin)*

### 4. Products (`/api/v1/products`) -> Redux `productSlice`
- `GET /api/v1/products` *(Public, optionalAuth)*
  - Query params:
    - `search` or `q`: server-side search across product name, description, brand name, category name
    - `category`: category UUID or slug (comma-separated supported)
    - `brand`: brand UUID or slug (comma-separated supported)
    - `minPrice`, `maxPrice`: numeric price range
    - `size`: exact match inside `sizes[]` (e.g., `SH`, `M`, `UK 9`)
    - `minRating`: `0`–`5`
    - `inStock`: `true` | `false`
    - `includeInactive`: `true` (admin only)
    - `sort`: `newest` | `price_asc` | `price_desc` | `top_rated` | `popular`
    - `page`, `limit` (default `1`, `12`, max `50`)
- `GET /api/v1/products/:idOrSlug` *(Public)* — Full product details, `images`, `specs`, `stockStatus` (`IN_STOCK` | `LOW_STOCK` | `OUT_OF_STOCK`), and `reviews`.
- `POST /api/v1/products` *(Admin)* — Body: `{ name, description, price, discount, stock, sizes, specs, categoryId, brandId, images[] }`
- `PATCH /api/v1/products/:id` *(Admin)*
- `DELETE /api/v1/products/:id` *(Admin)*

### 5. Cart (`/api/v1/cart`) -> Redux `cartSlice` *(Protected)*
- `GET /api/v1/cart` — Persisted cart + calculated `summary` (`itemCount`, `originalSubtotal`, `discountTotal`, `subtotal`, `shippingFee`, `total`).
- `POST /api/v1/cart/items` — Body: `{ productId, size?, quantity }`. Validates size & stock.
- `PATCH /api/v1/cart/items/:itemId` — Body: `{ quantity }` (`0` removes item).
- `DELETE /api/v1/cart/items/:itemId` — Removes cart line item.
- `DELETE /api/v1/cart` — Clears cart.
- `POST /api/v1/cart/sync` — Body: `{ items: [{ productId, size?, quantity }] }`. Merges guest Redux cart into DB cart on login.

### 6. Orders & Transactional Checkout (`/api/v1/orders`) -> Redux `orderSlice` *(Protected)*
- `POST /api/v1/orders` — Transactional checkout:
  - Body: `{ addressId? | shippingAddress?, saveAddress?, addressLabel?, paymentMethod: "COD" | "CARD", cardDetails?, notes? }`
  - Atomically decrements product stock (`stock >= quantity`), creates `Order`, `OrderItem[]`, and `OrderStatusHistory`, and clears cart inside `prisma.$transaction`.
- `GET /api/v1/orders` — Customer's order history (`?status=&page=&limit=`).
- `GET /api/v1/orders/:id` — Order details by UUID or `orderNumber`.
- `POST /api/v1/orders/:id/cancel` — Cancels `Pending` order and atomically restores stock.

### 7. Wishlist (`/api/v1/wishlist`) -> Redux `wishlistSlice` *(Protected)*
- `GET /api/v1/wishlist`
- `POST /api/v1/wishlist` — Body: `{ productId }`
- `DELETE /api/v1/wishlist/:productId`

### 8. Reviews (`/api/v1/products/:productId/reviews`, `/api/v1/reviews/:reviewId`)
- `GET /api/v1/products/:productId/reviews` *(Public, paginated)*
- `POST /api/v1/products/:productId/reviews` *(Protected, verified purchase required)* — Body: `{ rating, title?, comment }`. Recalculates `Product.averageRating` & `reviewCount`.
- `PATCH /api/v1/reviews/:reviewId` *(Protected, owner)* — Recalculates product rating.
- `DELETE /api/v1/reviews/:reviewId` *(Protected, owner or admin)* — Recalculates product rating.

### 9. Customer Profile, Addresses & Dashboard (`/api/v1/profile`) *(Protected)*
- `GET /api/v1/profile`
- `PATCH /api/v1/profile` — Body: `{ name?, phone?, currentPassword?, newPassword? }`
- `GET /api/v1/profile/dashboard` — Recent orders, order stats, wishlist summary, cart item count.
- `GET /api/v1/profile/addresses`, `POST /api/v1/profile/addresses`, `PATCH /api/v1/profile/addresses/:addressId`, `DELETE /api/v1/profile/addresses/:addressId`

### 10. Admin Dashboard & Operations (`/api/v1/admin`) *(Admin only)*
- `GET /api/v1/admin/dashboard` — Revenue, orders by status, 30-day `revenueTrend`, `topSellingProducts`, `lowStockItems`, `recentOrders`, user counts.
- `GET /api/v1/admin/orders` — Search (`orderNumber`, customer name/email), filter (`status`, `paymentMethod`, `paymentStatus`, `startDate`, `endDate`), sort, paginate.
- `PATCH /api/v1/admin/orders/:id/status` — Body: `{ status, note? }`. Enforces valid transitions, restores stock on `Cancelled`, marks COD `Paid` on `Delivered`, logs `OrderStatusHistory`.
- `GET /api/v1/admin/users` — Search & filter users (`role`, `isBlocked`, `page`, `limit`).
- `PATCH /api/v1/admin/users/:id` — Body: `{ isBlocked?, role? }`.
- `GET /api/v1/admin/low-stock` — Low-stock alerts (`?threshold=5&page=1&limit=20`).
- `GET /api/v1/admin/reviews` — Review moderation list (`?search=&productId=&rating=&page=&limit=`).
- `DELETE /api/v1/admin/reviews/:reviewId` — Remove inappropriate review & recalculate product rating.
