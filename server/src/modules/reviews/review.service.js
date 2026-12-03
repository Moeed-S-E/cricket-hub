const prisma = require('../../config/prisma');
const { NotFoundError, ForbiddenError, ConflictError } = require('../../utils/ApiError');

/**
 * Recalculates a product's averageRating and reviewCount inside an active transaction.
 */
async function recalculateProductRating(tx, productId) {
  const stats = await tx.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { rating: true },
  });

  const reviewCount = stats._count.rating || 0;
  const averageRating = reviewCount > 0 ? Number(Number(stats._avg.rating).toFixed(2)) : 0;

  await tx.product.update({
    where: { id: productId },
    data: {
      averageRating,
      reviewCount,
    },
  });

  return { averageRating, reviewCount };
}

async function listProductReviews(productId, { page, limit }) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, averageRating: true, reviewCount: true },
  });
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  const skip = (page - 1) * limit;
  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        user: { select: { id: true, name: true } },
      },
    }),
    prisma.review.count({ where: { productId } }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;
  return {
    reviews,
    ratingSummary: {
      averageRating: Number(product.averageRating),
      reviewCount: product.reviewCount,
    },
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

async function createReview(userId, productId, payload) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    throw new NotFoundError('Product not found');
  }

  const verifiedOrderItem = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: {
        userId,
        status: { not: 'Cancelled' },
      },
    },
  });

  if (!verifiedOrderItem) {
    throw new ForbiddenError('You can only rate and review products you have purchased');
  }

  const existing = await prisma.review.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (existing) {
    throw new ConflictError('You have already reviewed this product. Edit your existing review instead.');
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.create({
      data: {
        userId,
        productId,
        rating: payload.rating,
        title: payload.title ?? null,
        comment: payload.comment,
        isVerifiedPurchase: true,
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    const ratingSummary = await recalculateProductRating(tx, productId);
    return { review, ratingSummary };
  });
}

async function updateReview(userId, reviewId, payload) {
  const existing = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!existing) {
    throw new NotFoundError('Review not found');
  }
  if (existing.userId !== userId) {
    throw new ForbiddenError('You can only edit your own reviews');
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.update({
      where: { id: reviewId },
      data: {
        ...(payload.rating !== undefined ? { rating: payload.rating } : {}),
        ...(payload.title !== undefined ? { title: payload.title } : {}),
        ...(payload.comment !== undefined ? { comment: payload.comment } : {}),
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    const ratingSummary = await recalculateProductRating(tx, existing.productId);
    return { review, ratingSummary };
  });
}

async function deleteReview(actor, reviewId) {
  const existing = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!existing) {
    throw new NotFoundError('Review not found');
  }

  if (actor.role !== 'admin' && existing.userId !== actor.id) {
    throw new ForbiddenError('You do not have permission to delete this review');
  }

  return prisma.$transaction(async (tx) => {
    await tx.review.delete({ where: { id: reviewId } });
    const ratingSummary = await recalculateProductRating(tx, existing.productId);
    return { id: reviewId, productId: existing.productId, ratingSummary };
  });
}

module.exports = {
  listProductReviews,
  createReview,
  updateReview,
  deleteReview,
  recalculateProductRating,
};
