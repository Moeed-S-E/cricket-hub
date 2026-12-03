const prisma = require('../../config/prisma');
const { formatProduct } = require('../products/product.service');
const { NotFoundError } = require('../../utils/ApiError');

async function getWishlist(userId) {
  const entries = await prisma.wishlist.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    include: {
      product: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        },
      },
    },
  });

  return entries.map((entry) => ({
    id: entry.id,
    createdAt: entry.createdAt,
    product: formatProduct(entry.product),
  }));
}

async function addToWishlist(userId, productId) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    throw new NotFoundError('Product not found');
  }

  await prisma.wishlist.upsert({
    where: { userId_productId: { userId, productId } },
    update: {},
    create: { userId, productId },
  });

  return getWishlist(userId);
}

async function removeFromWishlist(userId, productId) {
  const existing = await prisma.wishlist.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (!existing) {
    throw new NotFoundError('Product is not in your wishlist');
  }

  await prisma.wishlist.delete({
    where: { userId_productId: { userId, productId } },
  });

  return getWishlist(userId);
}

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
