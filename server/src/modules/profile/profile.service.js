const bcrypt = require('bcrypt');
const prisma = require('../../config/prisma');
const { sanitizeUser } = require('../auth/auth.service');
const { formatOrder } = require('../orders/order.service');
const { formatProduct } = require('../products/product.service');
const { NotFoundError, BadRequestError } = require('../../utils/ApiError');

async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      addresses: {
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      },
    },
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return {
    user: sanitizeUser(user),
    addresses: user.addresses,
  };
}

async function updateProfile(userId, payload) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new NotFoundError('User not found');
  }

  const data = {};
  if (payload.name !== undefined) data.name = payload.name;
  if (payload.phone !== undefined) data.phone = payload.phone;

  if (payload.newPassword) {
    const matches = await bcrypt.compare(payload.currentPassword, user.passwordHash);
    if (!matches) {
      throw new BadRequestError('Current password is incorrect', null, 'INVALID_CURRENT_PASSWORD');
    }
    data.passwordHash = await bcrypt.hash(payload.newPassword, 10);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
  });

  return sanitizeUser(updated);
}

async function getCustomerDashboard(userId) {
  const [
    user,
    recentOrders,
    orderGroups,
    nonCancelledAgg,
    wishlistItems,
    wishlistCount,
    cart,
    addressCount,
  ] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                slug: true,
                images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
              },
            },
          },
        },
      },
    }),
    prisma.order.groupBy({
      by: ['status'],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.order.aggregate({
      where: { userId, status: { not: 'Cancelled' } },
      _sum: { total: true },
    }),
    prisma.wishlist.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: {
        product: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            brand: { select: { id: true, name: true, slug: true } },
            images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
          },
        },
      },
    }),
    prisma.wishlist.count({ where: { userId } }),
    prisma.cart.findUnique({
      where: { userId },
      include: { items: { select: { quantity: true } } },
    }),
    prisma.address.count({ where: { userId } }),
  ]);

  const statusCounts = {
    Pending: 0,
    Processing: 0,
    Shipped: 0,
    Delivered: 0,
    Cancelled: 0,
  };
  let totalOrders = 0;
  for (const row of orderGroups) {
    statusCounts[row.status] = row._count._all;
    totalOrders += row._count._all;
  }

  const cartItemCount = (cart?.items || []).reduce((acc, item) => acc + item.quantity, 0);

  return {
    profile: sanitizeUser(user),
    stats: {
      totalOrders,
      ordersByStatus: statusCounts,
      totalSpent: Number(nonCancelledAgg._sum.total || 0),
      wishlistCount,
      cartItemCount,
      addressCount,
    },
    recentOrders: recentOrders.map(formatOrder),
    wishlist: wishlistItems.map((entry) => ({
      id: entry.id,
      createdAt: entry.createdAt,
      product: formatProduct(entry.product),
    })),
  };
}

async function listAddresses(userId) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });
}

async function createAddress(userId, payload) {
  return prisma.$transaction(async (tx) => {
    const existingCount = await tx.address.count({ where: { userId } });
    const shouldBeDefault = payload.isDefault || existingCount === 0;

    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        ...payload,
        userId,
        isDefault: shouldBeDefault,
      },
    });
  });
}

async function updateAddress(userId, addressId, payload) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
  if (!existing) {
    throw new NotFoundError('Address not found');
  }

  return prisma.$transaction(async (tx) => {
    if (payload.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id: addressId },
      data: payload,
    });
  });
}

async function deleteAddress(userId, addressId) {
  const existing = await prisma.address.findFirst({
    where: { id: addressId, userId },
  });
  if (!existing) {
    throw new NotFoundError('Address not found');
  }

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id: addressId } });

    if (existing.isDefault) {
      const nextAddress = await tx.address.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });
      if (nextAddress) {
        await tx.address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        });
      }
    }
  });

  return { id: addressId };
}

module.exports = {
  getProfile,
  updateProfile,
  getCustomerDashboard,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
