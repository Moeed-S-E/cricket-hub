const crypto = require('crypto');
const prisma = require('../../config/prisma');
const { UUID_REGEX } = require('../../utils/taxonomyService');
const {
  roundCurrency,
  computeEffectivePrice,
  computeShippingFee,
} = require('../../utils/pricing');
const {
  BadRequestError,
  NotFoundError,
  ForbiddenError,
} = require('../../utils/ApiError');

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

function validateCardExpiry(cardDetails) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (
    cardDetails.expiryYear < currentYear ||
    (cardDetails.expiryYear === currentYear && cardDetails.expiryMonth < currentMonth)
  ) {
    throw new BadRequestError('Card has expired', null, 'CARD_EXPIRED');
  }
}

function formatOrder(order) {
  return {
    ...order,
    subtotal: Number(order.subtotal),
    shippingFee: Number(order.shippingFee),
    discountTotal: Number(order.discountTotal),
    total: Number(order.total),
    items: (order.items || []).map((item) => ({
      ...item,
      originalPrice: Number(item.originalPrice),
      discount: Number(item.discount),
      unitPrice: Number(item.unitPrice),
      lineTotal: Number(item.lineTotal),
    })),
  };
}

/**
 * Restores product stock and decrements soldCount for all items in a cancelled order.
 */
async function restoreOrderStock(tx, items) {
  for (const item of items) {
    const product = await tx.product.findUnique({
      where: { id: item.productId },
      select: { soldCount: true },
    });
    const nextSoldCount = Math.max(0, (product?.soldCount || 0) - item.quantity);

    await tx.product.update({
      where: { id: item.productId },
      data: {
        stock: { increment: item.quantity },
        soldCount: nextSoldCount,
      },
    });
  }
}

async function placeOrder(userId, payload) {
  if (payload.paymentMethod === 'CARD') {
    validateCardExpiry(payload.cardDetails);
  }

  return prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new BadRequestError('Your cart is empty', null, 'EMPTY_CART');
    }

    let resolvedAddressId = null;
    let shippingSnapshot;

    if (payload.addressId) {
      const savedAddress = await tx.address.findFirst({
        where: { id: payload.addressId, userId },
      });
      if (!savedAddress) {
        throw new NotFoundError('Selected shipping address not found');
      }
      resolvedAddressId = savedAddress.id;
      shippingSnapshot = {
        fullName: savedAddress.fullName,
        phone: savedAddress.phone,
        street: savedAddress.street,
        city: savedAddress.city,
        state: savedAddress.state,
        postalCode: savedAddress.postalCode,
        country: savedAddress.country,
      };
    } else {
      shippingSnapshot = payload.shippingAddress;
      if (payload.saveAddress) {
        const existingCount = await tx.address.count({ where: { userId } });
        const createdAddress = await tx.address.create({
          data: {
            userId,
            label: payload.addressLabel || 'Saved Address',
            ...shippingSnapshot,
            isDefault: existingCount === 0,
          },
        });
        resolvedAddressId = createdAddress.id;
      }
    }

    let subtotal = 0;
    let originalSubtotal = 0;
    const orderItemsData = [];

    for (const cartItem of cart.items) {
      const product = cartItem.product;
      if (!product.isActive) {
        throw new BadRequestError(`${product.name} is no longer available`);
      }

      // Atomic conditional stock decrement inside transaction prevents overselling
      const decremented = await tx.product.updateMany({
        where: {
          id: product.id,
          isActive: true,
          stock: { gte: cartItem.quantity },
        },
        data: {
          stock: { decrement: cartItem.quantity },
          soldCount: { increment: cartItem.quantity },
        },
      });

      if (decremented.count !== 1) {
        throw new BadRequestError(
          `Insufficient stock for ${product.name}. Only ${product.stock} left.`,
          null,
          'INSUFFICIENT_STOCK'
        );
      }

      const originalPrice = Number(product.price);
      const discount = Number(product.discount || 0);
      const unitPrice = computeEffectivePrice(originalPrice, discount);
      const lineTotal = roundCurrency(unitPrice * cartItem.quantity);
      const originalLineTotal = roundCurrency(originalPrice * cartItem.quantity);

      subtotal = roundCurrency(subtotal + lineTotal);
      originalSubtotal = roundCurrency(originalSubtotal + originalLineTotal);

      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        originalPrice,
        discount,
        unitPrice,
        size: cartItem.size,
        quantity: cartItem.quantity,
        lineTotal,
      });
    }

    const discountTotal = roundCurrency(originalSubtotal - subtotal);
    const shippingFee = computeShippingFee(subtotal);
    const total = roundCurrency(subtotal + shippingFee);

    const isCard = payload.paymentMethod === 'CARD';
    const last4 = isCard ? payload.cardDetails.cardNumber.slice(-4) : null;

    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        addressId: resolvedAddressId,
        status: 'Pending',
        paymentMethod: payload.paymentMethod,
        paymentStatus: isCard ? 'Paid' : 'Pending',
        paymentReference: isCard ? `SIM-CARD-****${last4}-${Date.now()}` : null,
        subtotal,
        shippingFee,
        discountTotal,
        total,
        shippingAddress: shippingSnapshot,
        notes: payload.notes ?? null,
        items: {
          create: orderItemsData,
        },
        statusHistory: {
          create: [
            {
              toStatus: 'Pending',
              changedById: userId,
              note: isCard ? 'Order placed and card payment authorized' : 'Order placed (Cash on Delivery)',
            },
          ],
        },
      },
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
        statusHistory: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    return formatOrder(order);
  });
}

async function listMyOrders(userId, { status, page, limit }) {
  const where = {
    userId,
    ...(status ? { status } : {}),
  };

  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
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

async function getOrderDetails(actor, idOrNumber) {
  const where = UUID_REGEX.test(idOrNumber) ? { id: idOrNumber } : { orderNumber: idOrNumber };
  const order = await prisma.order.findUnique({
    where,
    include: {
      user: { select: { id: true, name: true, email: true, phone: true } },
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
      statusHistory: {
        orderBy: { createdAt: 'asc' },
        include: {
          changedBy: { select: { id: true, name: true, role: true } },
        },
      },
    },
  });

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  if (actor.role !== 'admin' && order.userId !== actor.id) {
    throw new ForbiddenError('You are not authorized to view this order');
  }

  return formatOrder(order);
}

async function cancelMyOrder(userId, idOrNumber, reason) {
  const where = UUID_REGEX.test(idOrNumber) ? { id: idOrNumber } : { orderNumber: idOrNumber };

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where,
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundError('Order not found');
    }

    if (order.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own orders');
    }

    if (order.status !== 'Pending') {
      throw new BadRequestError(
        `Cannot cancel order in "${order.status}" status. Only Pending orders can be cancelled.`,
        null,
        'CANNOT_CANCEL_ORDER'
      );
    }

    // Atomic state guard prevents duplicate stock restoration on concurrent requests
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: 'Pending' },
      data: {
        status: 'Cancelled',
        cancelledAt: new Date(),
        paymentStatus: order.paymentStatus === 'Paid' ? 'Refunded' : order.paymentStatus,
      },
    });

    if (updated.count !== 1) {
      throw new BadRequestError('Order is no longer in Pending status', null, 'CANNOT_CANCEL_ORDER');
    }

    await restoreOrderStock(tx, order.items);

    await tx.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: 'Pending',
        toStatus: 'Cancelled',
        changedById: userId,
        note: reason || 'Cancelled by customer',
      },
    });

    const refreshed = await tx.order.findUnique({
      where: { id: order.id },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    return formatOrder(refreshed);
  });
}

module.exports = {
  placeOrder,
  listMyOrders,
  getOrderDetails,
  cancelMyOrder,
  restoreOrderStock,
  formatOrder,
};
