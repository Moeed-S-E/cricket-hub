const prisma = require('../../config/prisma');
const {
  roundCurrency,
  computeEffectivePrice,
  computeShippingFee,
  computeStockStatus,
} = require('../../utils/pricing');
const { NotFoundError, BadRequestError } = require('../../utils/ApiError');

const CART_INCLUDE = {
  items: {
    orderBy: { createdAt: 'asc' },
    include: {
      product: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        },
      },
    },
  },
};

async function getOrCreateCart(userId, tx = prisma) {
  let cart = await tx.cart.findUnique({
    where: { userId },
    include: CART_INCLUDE,
  });

  if (!cart) {
    cart = await tx.cart.create({
      data: { userId },
      include: CART_INCLUDE,
    });
  }

  return cart;
}

function formatCart(cart) {
  let subtotal = 0;
  let originalSubtotal = 0;
  let itemCount = 0;

  const items = cart.items.map((item) => {
    const originalPrice = Number(item.product.price);
    const discount = Number(item.product.discount || 0);
    const unitPrice = computeEffectivePrice(originalPrice, discount);
    const lineTotal = roundCurrency(unitPrice * item.quantity);
    const originalLineTotal = roundCurrency(originalPrice * item.quantity);

    subtotal = roundCurrency(subtotal + lineTotal);
    originalSubtotal = roundCurrency(originalSubtotal + originalLineTotal);
    itemCount += item.quantity;

    return {
      id: item.id,
      productId: item.productId,
      size: item.size,
      quantity: item.quantity,
      unitPrice,
      originalPrice,
      discount,
      lineTotal,
      stockAvailable: item.product.stock,
      stockStatus: computeStockStatus(item.product.stock),
      exceedsStock: !item.product.isActive || item.quantity > item.product.stock,
      product: {
        id: item.product.id,
        name: item.product.name,
        slug: item.product.slug,
        isActive: item.product.isActive,
        stock: item.product.stock,
        sizes: item.product.sizes,
        category: item.product.category,
        brand: item.product.brand,
        image: item.product.images[0] || null,
      },
    };
  });

  const discountTotal = roundCurrency(originalSubtotal - subtotal);
  const shippingFee = computeShippingFee(subtotal);
  const total = roundCurrency(subtotal + shippingFee);

  return {
    id: cart.id,
    items,
    summary: {
      itemCount,
      uniqueItemCount: items.length,
      originalSubtotal,
      discountTotal,
      subtotal,
      shippingFee,
      total,
    },
  };
}

function resolveValidatedSize(product, requestedSize) {
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  if (sizes.length === 0) {
    return requestedSize || '';
  }

  if (!requestedSize) {
    if (sizes.length === 1) return sizes[0];
    throw new BadRequestError(`Please select a size. Available sizes: ${sizes.join(', ')}`);
  }

  if (!sizes.includes(requestedSize)) {
    throw new BadRequestError(`Invalid size "${requestedSize}". Available sizes: ${sizes.join(', ')}`);
  }

  return requestedSize;
}

async function getCart(userId) {
  const cart = await getOrCreateCart(userId);
  return formatCart(cart);
}

async function addItem(userId, { productId, size, quantity }) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    throw new NotFoundError('Product not found or is no longer available');
  }

  if (product.stock <= 0) {
    throw new BadRequestError(`${product.name} is currently out of stock`, null, 'OUT_OF_STOCK');
  }

  const resolvedSize = resolveValidatedSize(product, size);
  const cart = await getOrCreateCart(userId);

  const existingItem = await prisma.cartItem.findUnique({
    where: {
      cartId_productId_size: {
        cartId: cart.id,
        productId,
        size: resolvedSize,
      },
    },
  });

  const desiredQty = (existingItem ? existingItem.quantity : 0) + quantity;
  if (desiredQty > product.stock) {
    throw new BadRequestError(
      `Only ${product.stock} unit(s) of ${product.name} available in stock`,
      null,
      'INSUFFICIENT_STOCK'
    );
  }

  await prisma.cartItem.upsert({
    where: {
      cartId_productId_size: {
        cartId: cart.id,
        productId,
        size: resolvedSize,
      },
    },
    update: { quantity: desiredQty },
    create: {
      cartId: cart.id,
      productId,
      size: resolvedSize,
      quantity,
    },
  });

  const updated = await getOrCreateCart(userId);
  return formatCart(updated);
}

async function updateItem(userId, itemId, { quantity }) {
  const cart = await getOrCreateCart(userId);
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cartId: cart.id },
    include: { product: true },
  });

  if (!item) {
    throw new NotFoundError('Cart item not found');
  }

  if (quantity === 0) {
    await prisma.cartItem.delete({ where: { id: item.id } });
  } else {
    if (!item.product.isActive || item.product.stock <= 0) {
      throw new BadRequestError(`${item.product.name} is currently out of stock`, null, 'OUT_OF_STOCK');
    }
    if (quantity > item.product.stock) {
      throw new BadRequestError(
        `Only ${item.product.stock} unit(s) of ${item.product.name} available in stock`,
        null,
        'INSUFFICIENT_STOCK'
      );
    }
    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });
  }

  const updated = await getOrCreateCart(userId);
  return formatCart(updated);
}

async function removeItem(userId, itemId) {
  const cart = await getOrCreateCart(userId);
  const item = await prisma.cartItem.findFirst({
    where: { id: itemId, cartId: cart.id },
  });

  if (!item) {
    throw new NotFoundError('Cart item not found');
  }

  await prisma.cartItem.delete({ where: { id: item.id } });
  const updated = await getOrCreateCart(userId);
  return formatCart(updated);
}

async function clearCart(userId) {
  const cart = await getOrCreateCart(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  const updated = await getOrCreateCart(userId);
  return formatCart(updated);
}

async function syncCart(userId, { items }) {
  await prisma.$transaction(async (tx) => {
    const cart = await getOrCreateCart(userId, tx);
    for (const entry of items) {
      const product = await tx.product.findUnique({ where: { id: entry.productId } });
      if (!product || !product.isActive || product.stock <= 0) continue;

      let resolvedSize = entry.size || '';
      if (product.sizes.length > 0) {
        if (!resolvedSize && product.sizes.length === 1) {
          resolvedSize = product.sizes[0];
        } else if (!product.sizes.includes(resolvedSize)) {
          continue;
        }
      }

      const existing = await tx.cartItem.findUnique({
        where: {
          cartId_productId_size: {
            cartId: cart.id,
            productId: product.id,
            size: resolvedSize,
          },
        },
      });

      const cappedQuantity = Math.min(product.stock, (existing ? existing.quantity : 0) + entry.quantity);
      if (cappedQuantity <= 0) continue;

      await tx.cartItem.upsert({
        where: {
          cartId_productId_size: {
            cartId: cart.id,
            productId: product.id,
            size: resolvedSize,
          },
        },
        update: { quantity: cappedQuantity },
        create: {
          cartId: cart.id,
          productId: product.id,
          size: resolvedSize,
          quantity: cappedQuantity,
        },
      });
    }
  });

  const updated = await getOrCreateCart(userId);
  return formatCart(updated);
}

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  syncCart,
  formatCart,
  getOrCreateCart,
};
