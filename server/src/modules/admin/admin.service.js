const prisma = require('../../config/prisma');
const env = require('../../config/env');
const { UUID_REGEX } = require('../../utils/taxonomyService');
const { formatProduct } = require('../products/product.service');
const { formatOrder, restoreOrderStock } = require('../orders/order.service');
const { sanitizeUser } = require('../auth/auth.service');
const { roundCurrency } = require('../../utils/pricing');
const { BadRequestError, NotFoundError } = require('../../utils/ApiError');

const ALLOWED_ORDER_TRANSITIONS = {
  Pending: ['Processing', 'Shipped', 'Delivered', 'Cancelled'],
  Processing: ['Shipped', 'Delivered', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

const ORDER_SORT_MAP = {
  newest: { createdAt: 'desc' },
  oldest: { createdAt: 'asc' },
  total_desc: { total: 'desc' },
  total_asc: { total: 'asc' },
};

async function getDashboard({ days = 30, lowStockThreshold } = {}) {
  const threshold = lowStockThreshold ?? env.lowStockThreshold;
  const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [
    revenueAgg,
    totalOrders,
    ordersByStatusRaw,
    totalUsers,
    newUsersCount,
    totalProducts,
    outOfStockCount,
    lowStockCount,
    lowStockProducts,
    topSellingProducts,
    recentOrders,
    trendOrders,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { status: { not: 'Cancelled' } },
      _sum: { total: true },
    }),
    prisma.order.count(),
    prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
      _sum: { total: true },
    }),
    prisma.user.count({ where: { role: 'customer' } }),
    prisma.user.count({
      where: { role: 'customer', createdAt: { gte: sinceDate } },
    }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: true, stock: 0 } }),
    prisma.product.count({ where: { isActive: true, stock: { gt: 0, lte: threshold } } }),
    prisma.product.findMany({
      where: { isActive: true, stock: { lte: threshold } },
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
      take: 10,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
      },
    }),
    prisma.product.findMany({
      where: { isActive: true },
      orderBy: [{ soldCount: 'desc' }, { averageRating: 'desc' }],
      take: 5,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
      },
    }),
    prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: true,
      },
    }),
    prisma.order.findMany({
      where: {
        createdAt: { gte: sinceDate },
        status: { not: 'Cancelled' },
      },
      orderBy: { createdAt: 'asc' },
      select: { createdAt: true, total: true },
    }),
  ]);

  const ordersByStatus = {
    Pending: { count: 0, revenue: 0 },
    Processing: { count: 0, revenue: 0 },
    Shipped: { count: 0, revenue: 0 },
    Delivered: { count: 0, revenue: 0 },
    Cancelled: { count: 0, revenue: 0 },
  };
  for (const row of ordersByStatusRaw) {
    ordersByStatus[row.status] = {
      count: row._count._all,
      revenue: Number(row._sum.total || 0),
    };
  }

  const dailyMap = new Map();
  for (const order of trendOrders) {
    const dayKey = order.createdAt.toISOString().slice(0, 10);
    const current = dailyMap.get(dayKey) || { date: dayKey, revenue: 0, orders: 0 };
    current.revenue = roundCurrency(current.revenue + Number(order.total));
    current.orders += 1;
    dailyMap.set(dayKey, current);
  }

  return {
    summary: {
      totalRevenue: Number(revenueAgg._sum.total || 0),
      totalOrders,
      totalUsers,
      newUsersLastNDays: newUsersCount,
      totalProducts,
      lowStockCount,
      outOfStockCount,
      lowStockThreshold: threshold,
      periodDays: days,
    },
    ordersByStatus,
    revenueTrend: Array.from(dailyMap.values()),
    topSellingProducts: topSellingProducts.map(formatProduct),
    lowStockItems: lowStockProducts.map(formatProduct),
    recentOrders: recentOrders.map(formatOrder),
  };
}

async function listOrders(query) {
  const { search, status, paymentMethod, paymentStatus, startDate, endDate, sort, page, limit } = query;
  const andFilters = [];

  if (status) andFilters.push({ status });
  if (paymentMethod) andFilters.push({ paymentMethod });
  if (paymentStatus) andFilters.push({ paymentStatus });

  if (startDate || endDate) {
    const createdAt = {};
    if (startDate) {
      const parsedStart = new Date(startDate);
      if (Number.isNaN(parsedStart.getTime())) throw new BadRequestError('Invalid startDate');
      createdAt.gte = parsedStart;
    }
    if (endDate) {
      const parsedEnd = new Date(endDate);
      if (Number.isNaN(parsedEnd.getTime())) throw new BadRequestError('Invalid endDate');
      createdAt.lte = parsedEnd;
    }
    andFilters.push({ createdAt });
  }

  if (search) {
    andFilters.push({
      OR: [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        ...(UUID_REGEX.test(search) ? [{ id: search }] : []),
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
      ],
    });
  }

  const where = andFilters.length > 0 ? { AND: andFilters } : {};
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: ORDER_SORT_MAP[sort] || ORDER_SORT_MAP.newest,
      skip,
      take: limit,
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
      },
    }),
    prisma.order.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;
  return {
    orders: orders.map(formatOrder),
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

async function updateOrderStatus(adminUserId, idOrNumber, { status: nextStatus, note }) {
  const where = UUID_REGEX.test(idOrNumber) ? { id: idOrNumber } : { orderNumber: idOrNumber };

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where,
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.status === nextStatus) {
      throw new BadRequestError(`Order is already in "${nextStatus}" status`);
    }

    const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new BadRequestError(
        `Invalid order status transition from "${order.status}" to "${nextStatus}"`,
        null,
        'INVALID_STATUS_TRANSITION'
      );
    }

    let nextPaymentStatus = order.paymentStatus;
    if (nextStatus === 'Delivered' && order.paymentMethod === 'COD') {
      nextPaymentStatus = 'Paid';
    } else if (nextStatus === 'Cancelled' && order.paymentStatus === 'Paid') {
      nextPaymentStatus = 'Refunded';
    }

    const updated = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: {
        status: nextStatus,
        paymentStatus: nextPaymentStatus,
        cancelledAt: nextStatus === 'Cancelled' ? new Date() : order.cancelledAt,
      },
    });

    if (updated.count !== 1) {
      throw new BadRequestError('Order status changed concurrently; please retry');
    }

    if (nextStatus === 'Cancelled') {
      await restoreOrderStock(tx, order.items);
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: nextStatus,
        changedById: adminUserId,
        note: note || `Status updated to ${nextStatus} by admin`,
      },
    });

    const refreshed = await tx.order.findUnique({
      where: { id: order.id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    return formatOrder(refreshed);
  });
}

async function listUsers({ search, role, isBlocked, page, limit }) {
  const andFilters = [];
  if (role) andFilters.push({ role });
  if (isBlocked !== undefined) andFilters.push({ isBlocked: isBlocked === 'true' });
  if (search) {
    andFilters.push({
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ],
    });
  }

  const where = andFilters.length > 0 ? { AND: andFilters } : {};
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        _count: { select: { orders: true, reviews: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;
  return {
    users: users.map((u) => ({
      ...sanitizeUser(u),
      _count: u._count,
    })),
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

async function updateUser(adminUserId, targetUserId, payload) {
  if (adminUserId === targetUserId) {
    if (payload.isBlocked === true) {
      throw new BadRequestError('You cannot block your own admin account');
    }
    if (payload.role && payload.role !== 'admin') {
      throw new BadRequestError('You cannot demote your own admin role');
    }
  }

  const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!existing) {
    throw new NotFoundError('User not found');
  }

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: {
      ...(payload.isBlocked !== undefined ? { isBlocked: payload.isBlocked } : {}),
      ...(payload.role !== undefined ? { role: payload.role } : {}),
    },
  });

  return sanitizeUser(updated);
}

async function listLowStockProducts({ threshold, page, limit }) {
  const effectiveThreshold = threshold ?? env.lowStockThreshold;
  const where = {
    isActive: true,
    stock: { lte: effectiveThreshold },
  };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
      skip,
      take: limit,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;
  return {
    threshold: effectiveThreshold,
    products: items.map(formatProduct),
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

async function listReviewsForModeration({ search, productId, rating, page, limit }) {
  const andFilters = [];
  if (productId) andFilters.push({ productId });
  if (rating) andFilters.push({ rating });
  if (search) {
    andFilters.push({
      OR: [
        { comment: { contains: search, mode: 'insensitive' } },
        { title: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { product: { name: { contains: search, mode: 'insensitive' } } },
      ],
    });
  }

  const where = andFilters.length > 0 ? { AND: andFilters } : {};
  const skip = (page - 1) * limit;

  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        user: { select: { id: true, name: true, email: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
    }),
    prisma.review.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;
  return {
    reviews,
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

module.exports = {
  getDashboard,
  listOrders,
  updateOrderStatus,
  listUsers,
  updateUser,
  listLowStockProducts,
  listReviewsForModeration,
};
