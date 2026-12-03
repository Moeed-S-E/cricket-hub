process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const prisma = require('../src/config/prisma');

let server;
let baseUrl;

const testRunSuffix = Date.now();
const testCustomerEmail = `test.customer.${testRunSuffix}@crickethub.pk`;

let customerToken;
let customerId;
let adminToken;
let createdProductId;
let createdCategoryId;
let createdBrandId;
let codOrderId;
let cardOrderId;
let reviewId;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  return { status: res.status, data };
}

describe('CricketHub Backend REST API (Prisma ORM + PostgreSQL)', () => {
  before(async () => {
    await prisma.$connect();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
  });

  after(async () => {
    // Clean up test data created during the run so seeded DB stays pristine
    if (createdProductId) {
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
    if (createdCategoryId) {
      await prisma.category.deleteMany({ where: { id: createdCategoryId } });
    }
    if (createdBrandId) {
      await prisma.brand.deleteMany({ where: { id: createdBrandId } });
    }
    if (customerId) {
      // Restore stock for any non-cancelled test orders before removing them
      const orders = await prisma.order.findMany({
        where: { userId: customerId },
        include: { items: true },
      });
      for (const order of orders) {
        if (order.status !== 'Cancelled') {
          for (const item of order.items) {
            await prisma.product.update({
              where: { id: item.productId },
              data: {
                stock: { increment: item.quantity },
                soldCount: { decrement: item.quantity },
              },
            });
          }
        }
      }
      await prisma.order.deleteMany({ where: { userId: customerId } });
      await prisma.user.deleteMany({ where: { id: customerId } });
    }

    await prisma.$disconnect();
    await new Promise((resolve) => server.close(resolve));
  });

  it('health check, Swagger UI docs, and 404 custom error format work', async () => {
    const health = await request('/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.success, true);

    const rootBase = baseUrl.replace('/api/v1', '');
    const specRes = await fetch(`${rootBase}/api-docs.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.ok(spec.paths['/products']);
    assert.ok(spec.paths['/orders']);
    assert.ok(spec.paths['/admin/dashboard']);

    const uiRes = await fetch(`${rootBase}/api-docs/`);
    assert.equal(uiRes.status, 200);
    const uiHtml = await uiRes.text();
    assert.ok(uiHtml.includes('swagger-ui'));

    const missing = await request('/non-existent-route');
    assert.equal(missing.status, 404);
    assert.equal(missing.data.success, false);
    assert.equal(missing.data.error.code, 'ROUTE_NOT_FOUND');
  });

  it('registers, prevents duplicate email, logs in, and enforces auth & RBAC', async () => {
    const reg = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Cricketer',
        email: testCustomerEmail,
        password: 'Password@123',
        phone: '+92-300-9999999',
      },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.data.user.role, 'customer');
    assert.ok(reg.data.data.token);
    customerToken = reg.data.data.token;
    customerId = reg.data.data.user.id;

    const dup = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Test Cricketer',
        email: testCustomerEmail,
        password: 'Password@123',
        phone: '+92-300-9999999',
      },
    });
    assert.equal(dup.status, 409);

    const badLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: testCustomerEmail, password: 'WrongPassword!' },
    });
    assert.equal(badLogin.status, 401);

    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@crickethub.pk', password: 'Admin@1234' },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.data.user.role, 'admin');
    adminToken = adminLogin.data.data.token;

    const unauthCart = await request('/cart');
    assert.equal(unauthCart.status, 401);

    const forbiddenAdmin = await request('/admin/dashboard', { token: customerToken });
    assert.equal(forbiddenAdmin.status, 403);
  });

  it('supports catalogue browsing, search, combined filters, sorting, pagination, and product details', async () => {
    const cats = await request('/categories');
    assert.equal(cats.status, 200);
    assert.ok(cats.data.data.categories.length >= 8);

    const brands = await request('/brands');
    assert.equal(brands.status, 200);
    assert.ok(brands.data.data.brands.length >= 8);

    const searchRes = await request('/products?search=Kookaburra');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.data.data.products.length >= 2);

    const filteredRes = await request(
      '/products?category=bats&brand=kookaburra&minPrice=100&maxPrice=600&size=SH&inStock=true&minRating=4&sort=price_desc&page=1&limit=5'
    );
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredRes.data.meta.page, 1);
    assert.equal(filteredRes.data.meta.limit, 5);
    assert.ok(filteredRes.data.data.products.length >= 1);

    const detail = await request('/products/kookaburra-kahuna-pro-english-willow-bat');
    assert.equal(detail.status, 200);
    assert.ok(detail.data.data.product.specs.willowType);
    assert.ok(Array.isArray(detail.data.data.product.images));
    assert.ok(Array.isArray(detail.data.data.product.reviews));
  });

  it('allows admin CRUD on categories, brands, and products', async () => {
    const catRes = await request('/categories', {
      method: 'POST',
      token: adminToken,
      body: { name: `Test Training Gear ${testRunSuffix}` },
    });
    assert.equal(catRes.status, 201);
    createdCategoryId = catRes.data.data.category.id;

    const brandRes = await request('/brands', {
      method: 'POST',
      token: adminToken,
      body: { name: `Test Brand ${testRunSuffix}` },
    });
    assert.equal(brandRes.status, 201);
    createdBrandId = brandRes.data.data.brand.id;

    const prodRes = await request('/products', {
      method: 'POST',
      token: adminToken,
      body: {
        name: `Test Pro Batting Tee ${testRunSuffix}`,
        description: 'Heavy-duty adjustable cricket batting training tee for nets.',
        price: 65.0,
        discount: 10,
        stock: 20,
        sizes: ['Standard'],
        specs: { material: 'Polyurethane' },
        categoryId: createdCategoryId,
        brandId: createdBrandId,
        images: [{ url: 'https://images.crickethub.example/test-tee.jpg', isPrimary: true }],
      },
    });
    assert.equal(prodRes.status, 201);
    createdProductId = prodRes.data.data.product.id;
    assert.equal(prodRes.data.data.product.effectivePrice, 58.5);

    const updateProd = await request(`/products/${createdProductId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { stock: 25, price: 70.0 },
    });
    assert.equal(updateProd.status, 200);
    assert.equal(updateProd.data.data.product.stock, 25);

    const delProd = await request(`/products/${createdProductId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delProd.status, 200);
    createdProductId = null;

    const delCat = await request(`/categories/${createdCategoryId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delCat.status, 200);
    createdCategoryId = null;

    const delBrand = await request(`/brands/${createdBrandId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delBrand.status, 200);
    createdBrandId = null;
  });

  it('validates stock in cart, persists cart, executes transactional checkout & stock restoration on cancel', async () => {
    const outOfStockProd = await prisma.product.findUnique({
      where: { slug: 'gray-nicolls-legend-limited-edition-bat' },
    });
    const oosRes = await request('/cart/items', {
      method: 'POST',
      token: customerToken,
      body: { productId: outOfStockProd.id, size: 'SH', quantity: 1 },
    });
    assert.equal(oosRes.status, 400);
    assert.equal(oosRes.data.error.code, 'OUT_OF_STOCK');

    const ballProd = await prisma.product.findUnique({
      where: { slug: 'kookaburra-turf-red-match-ball' },
    });
    const initialStock = ballProd.stock;

    const invalidSize = await request('/cart/items', {
      method: 'POST',
      token: customerToken,
      body: { productId: ballProd.id, size: 'INVALID', quantity: 1 },
    });
    assert.equal(invalidSize.status, 400);

    const tooMany = await request('/cart/items', {
      method: 'POST',
      token: customerToken,
      body: { productId: ballProd.id, size: 'Senior 156g', quantity: 99 },
    });
    assert.equal(tooMany.status, 400);
    assert.equal(tooMany.data.error.code, 'INSUFFICIENT_STOCK');

    const addRes = await request('/cart/items', {
      method: 'POST',
      token: customerToken,
      body: { productId: ballProd.id, size: 'Senior 156g', quantity: 2 },
    });
    assert.equal(addRes.status, 201);
    const cartItemId = addRes.data.data.cart.items[0].id;

    const patchCart = await request(`/cart/items/${cartItemId}`, {
      method: 'PATCH',
      token: customerToken,
      body: { quantity: 3 },
    });
    assert.equal(patchCart.status, 200);
    assert.equal(patchCart.data.data.cart.summary.itemCount, 3);

    const persistedCart = await request('/cart', { token: customerToken });
    assert.equal(persistedCart.status, 200);
    assert.equal(persistedCart.data.data.cart.summary.itemCount, 3);

    // COD checkout
    const codCheckout = await request('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        paymentMethod: 'COD',
        saveAddress: true,
        addressLabel: 'Test Home',
        shippingAddress: {
          fullName: 'Test Cricketer',
          phone: '+92-300-9999999',
          street: '100 Stadium Avenue',
          city: 'Lahore',
          state: 'Punjab',
          postalCode: '54000',
        },
      },
    });
    assert.equal(codCheckout.status, 201);
    codOrderId = codCheckout.data.data.order.id;
    assert.equal(codCheckout.data.data.order.status, 'Pending');

    const afterOrderProduct = await prisma.product.findUnique({ where: { id: ballProd.id } });
    assert.equal(afterOrderProduct.stock, initialStock - 3);

    // Cancel Pending COD order -> restores stock
    const cancelRes = await request(`/orders/${codOrderId}/cancel`, {
      method: 'POST',
      token: customerToken,
      body: { reason: 'Changed size preference' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.data.order.status, 'Cancelled');

    const afterCancelProduct = await prisma.product.findUnique({ where: { id: ballProd.id } });
    assert.equal(afterCancelProduct.stock, initialStock);

    // Simulated Card checkout + Admin transitions to Processing -> customer cannot cancel
    await request('/cart/sync', {
      method: 'POST',
      token: customerToken,
      body: {
        items: [{ productId: ballProd.id, size: 'Senior 156g', quantity: 1 }],
      },
    });

    const addressesRes = await request('/profile/addresses', { token: customerToken });
    assert.equal(addressesRes.status, 200);
    const savedAddressId = addressesRes.data.data.addresses[0].id;

    const cardCheckout = await request('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        addressId: savedAddressId,
        paymentMethod: 'CARD',
        cardDetails: {
          cardHolderName: 'Test Cricketer',
          cardNumber: '4242424242424242',
          expiryMonth: 12,
          expiryYear: 2029,
          cvv: '123',
        },
      },
    });
    assert.equal(cardCheckout.status, 201);
    cardOrderId = cardCheckout.data.data.order.id;
    assert.equal(cardCheckout.data.data.order.paymentStatus, 'Paid');

    const adminUpdate = await request(`/admin/orders/${cardOrderId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'Processing', note: 'Dispatched to packing' },
    });
    assert.equal(adminUpdate.status, 200);
    assert.equal(adminUpdate.data.data.order.status, 'Processing');

    const lateCancel = await request(`/orders/${cardOrderId}/cancel`, {
      method: 'POST',
      token: customerToken,
    });
    assert.equal(lateCancel.status, 400);
    assert.equal(lateCancel.data.error.code, 'CANNOT_CANCEL_ORDER');
  });

  it('manages wishlist, verified-purchase reviews with rating recalculation, profile, and admin dashboards', async () => {
    const ballProd = await prisma.product.findUnique({
      where: { slug: 'kookaburra-turf-red-match-ball' },
    });
    const helmetProd = await prisma.product.findUnique({
      where: { slug: 'masuri-c-line-titanium-helmet' },
    });

    // Wishlist add & remove
    const wishAdd = await request('/wishlist', {
      method: 'POST',
      token: customerToken,
      body: { productId: helmetProd.id },
    });
    assert.equal(wishAdd.status, 201);
    assert.equal(wishAdd.data.data.items.length, 1);

    const wishRemove = await request(`/wishlist/${helmetProd.id}`, {
      method: 'DELETE',
      token: customerToken,
    });
    assert.equal(wishRemove.status, 200);
    assert.equal(wishRemove.data.data.items.length, 0);

    // Unpurchased review blocked
    const unpurchasedReview = await request(`/products/${helmetProd.id}/reviews`, {
      method: 'POST',
      token: customerToken,
      body: { rating: 5, title: 'Great', comment: 'Never actually bought it though.' },
    });
    assert.equal(unpurchasedReview.status, 403);

    // Purchased review allowed + updates averageRating
    const createRev = await request(`/products/${ballProd.id}/reviews`, {
      method: 'POST',
      token: customerToken,
      body: { rating: 4, title: 'Solid seam', comment: 'Great swing for 30 overs on turf.' },
    });
    assert.equal(createRev.status, 201);
    reviewId = createRev.data.data.review.id;
    assert.equal(createRev.data.data.ratingSummary.averageRating, 4);

    const editRev = await request(`/reviews/${reviewId}`, {
      method: 'PATCH',
      token: customerToken,
      body: { rating: 5 },
    });
    assert.equal(editRev.status, 200);
    assert.equal(editRev.data.data.ratingSummary.averageRating, 5);

    // Admin moderates & removes review
    const adminMod = await request('/admin/reviews', { token: adminToken });
    assert.equal(adminMod.status, 200);

    const delRev = await request(`/admin/reviews/${reviewId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delRev.status, 200);
    assert.equal(delRev.data.data.ratingSummary.reviewCount, 0);

    // Customer order history & details
    const myOrders = await request('/orders?page=1&limit=10', { token: customerToken });
    assert.equal(myOrders.status, 200);
    assert.ok(myOrders.data.data.orders.length >= 2);

    const orderDetail = await request(`/orders/${cardOrderId}`, { token: customerToken });
    assert.equal(orderDetail.status, 200);
    assert.ok(orderDetail.data.data.order.statusHistory.length >= 2);

    // Admin orders search/filter/sort/pagination
    const adminOrders = await request('/admin/orders?status=Processing&sort=total_desc&page=1&limit=10', {
      token: adminToken,
    });
    assert.equal(adminOrders.status, 200);
    assert.ok(adminOrders.data.data.orders.length >= 1);

    // Validation error 422 returns field details
    const badReg = await request('/auth/register', {
      method: 'POST',
      body: { name: 'A', email: 'not-an-email', password: '123', phone: '1' },
    });
    assert.equal(badReg.status, 422);
    assert.equal(badReg.data.error.code, 'VALIDATION_ERROR');
    assert.ok(Array.isArray(badReg.data.error.details) && badReg.data.error.details.length > 0);

    // Customer profile & dashboard
    const patchProfile = await request('/profile', {
      method: 'PATCH',
      token: customerToken,
      body: { name: 'Updated Test Cricketer' },
    });
    assert.equal(patchProfile.status, 200);
    assert.equal(patchProfile.data.data.user.name, 'Updated Test Cricketer');

    const custDash = await request('/profile/dashboard', { token: customerToken });
    assert.equal(custDash.status, 200);
    assert.ok(custDash.data.data.dashboard.stats.totalOrders >= 2);

    // Admin dashboard, low-stock alerts, orders search, and user block/unblock
    const adminDash = await request('/admin/dashboard', { token: adminToken });
    assert.equal(adminDash.status, 200);
    assert.ok(adminDash.data.data.dashboard.summary.totalRevenue > 0);
    assert.ok(Array.isArray(adminDash.data.data.dashboard.lowStockItems));

    const lowStock = await request('/admin/low-stock?threshold=5', { token: adminToken });
    assert.equal(lowStock.status, 200);
    assert.ok(lowStock.data.data.products.length >= 1);

    const blockUser = await request(`/admin/users/${customerId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { isBlocked: true },
    });
    assert.equal(blockUser.status, 200);
    assert.equal(blockUser.data.data.user.isBlocked, true);

    const blockedCheck = await request('/profile', { token: customerToken });
    assert.equal(blockedCheck.status, 403);

    const unblockUser = await request(`/admin/users/${customerId}`, {
      method: 'PATCH',
      token: adminToken,
      body: { isBlocked: false },
    });
    assert.equal(unblockUser.status, 200);
  });
});
