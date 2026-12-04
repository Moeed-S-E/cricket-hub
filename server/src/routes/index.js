const express = require('express');
const prisma = require('../config/prisma');
const authRoutes = require('../modules/auth/auth.routes');
const categoryRoutes = require('../modules/categories/category.routes');
const brandRoutes = require('../modules/brands/brand.routes');
const productRoutes = require('../modules/products/product.routes');
const cartRoutes = require('../modules/cart/cart.routes');
const wishlistRoutes = require('../modules/wishlist/wishlist.routes');
const reviewRoutes = require('../modules/reviews/review.routes');
const orderRoutes = require('../modules/orders/order.routes');
const profileRoutes = require('../modules/profile/profile.routes');
const adminRoutes = require('../modules/admin/admin.routes');

const { responseCache, invalidateOnWrite } = require('../middlewares/cache.middleware');

const router = express.Router();

router.use(invalidateOnWrite);
router.use(['/categories', '/brands', '/products'], responseCache);

router.get('/health', async (_req, res, next) => {
  try {
    await prisma.user.count();
    res.json({
      success: true,
      message: 'CricketHub API is healthy',
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/brands', brandRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/', reviewRoutes);
router.use('/orders', orderRoutes);
router.use('/profile', profileRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
