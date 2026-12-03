const prisma = require('../../config/prisma');
const { slugify } = require('../../utils/slugify');
const { UUID_REGEX } = require('../../utils/taxonomyService');
const { computeEffectivePrice, computeStockStatus } = require('../../utils/pricing');
const { NotFoundError, ConflictError, BadRequestError } = require('../../utils/ApiError');

const SORT_MAP = {
  price_asc: [{ price: 'asc' }],
  price_desc: [{ price: 'desc' }],
  newest: [{ createdAt: 'desc' }],
  top_rated: [{ averageRating: 'desc' }, { reviewCount: 'desc' }],
  rating: [{ averageRating: 'desc' }, { reviewCount: 'desc' }],
  popular: [{ soldCount: 'desc' }, { createdAt: 'desc' }],
  popularity: [{ soldCount: 'desc' }, { createdAt: 'desc' }],
};

function formatProduct(product) {
  const price = Number(product.price);
  const discount = Number(product.discount || 0);
  return {
    ...product,
    price,
    discount,
    effectivePrice: computeEffectivePrice(price, discount),
    averageRating: Number(product.averageRating || 0),
    stockStatus: computeStockStatus(product.stock),
  };
}

function splitFilterValues(rawValue) {
  return String(rawValue)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

function buildTaxonomyFilter(values, relationKey) {
  const ids = values.filter((v) => UUID_REGEX.test(v));
  const slugs = values.filter((v) => !UUID_REGEX.test(v));
  const conditions = [];
  if (ids.length > 0) conditions.push({ [`${relationKey}Id`]: { in: ids } });
  if (slugs.length > 0) conditions.push({ [relationKey]: { slug: { in: slugs } } });
  return conditions.length === 1 ? conditions[0] : { OR: conditions };
}

async function listProducts(query, { isAdmin = false } = {}) {
  const {
    search,
    q,
    category,
    brand,
    minPrice,
    maxPrice,
    size,
    minRating,
    inStock,
    includeInactive,
    sort,
    page,
    limit,
  } = query;

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new BadRequestError('minPrice cannot be greater than maxPrice');
  }

  const andFilters = [];

  if (!(isAdmin && includeInactive === 'true')) {
    andFilters.push({ isActive: true });
  }

  const keyword = search || q;
  if (keyword) {
    andFilters.push({
      OR: [
        { name: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
        { brand: { name: { contains: keyword, mode: 'insensitive' } } },
        { category: { name: { contains: keyword, mode: 'insensitive' } } },
      ],
    });
  }

  if (category) {
    const values = splitFilterValues(category);
    if (values.length > 0) {
      andFilters.push(buildTaxonomyFilter(values, 'category'));
    }
  }

  if (brand) {
    const values = splitFilterValues(brand);
    if (values.length > 0) {
      andFilters.push(buildTaxonomyFilter(values, 'brand'));
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceFilter = {};
    if (minPrice !== undefined) priceFilter.gte = minPrice;
    if (maxPrice !== undefined) priceFilter.lte = maxPrice;
    andFilters.push({ price: priceFilter });
  }

  if (size) {
    andFilters.push({ sizes: { has: size } });
  }

  if (minRating !== undefined) {
    andFilters.push({ averageRating: { gte: minRating } });
  }

  if (inStock === 'true') {
    andFilters.push({ stock: { gt: 0 } });
  }

  const where = andFilters.length > 0 ? { AND: andFilters } : {};
  const orderBy = SORT_MAP[sort] || SORT_MAP.newest;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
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

async function getProductByIdOrSlug(idOrSlug, { isAdmin = false } = {}) {
  const where = UUID_REGEX.test(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug };

  const product = await prisma.product.findUnique({
    where,
    include: {
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      reviews: {
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!product || (!product.isActive && !isAdmin)) {
    throw new NotFoundError('Product not found');
  }

  return formatProduct(product);
}

async function ensureCategoryAndBrandExist(categoryId, brandId) {
  if (categoryId) {
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) throw new BadRequestError('Referenced categoryId does not exist');
  }
  if (brandId) {
    const brand = await prisma.brand.findUnique({ where: { id: brandId } });
    if (!brand) throw new BadRequestError('Referenced brandId does not exist');
  }
}

async function createProduct(payload) {
  await ensureCategoryAndBrandExist(payload.categoryId, payload.brandId);

  const slug = payload.slug ? slugify(payload.slug) : slugify(payload.name);
  const existingSlug = await prisma.product.findUnique({ where: { slug } });
  if (existingSlug) {
    throw new ConflictError('A product with this slug already exists');
  }

  const { images = [], ...fields } = payload;
  const normalizedImages = normalizeImages(images);

  const product = await prisma.product.create({
    data: {
      ...fields,
      slug,
      images: normalizedImages.length > 0 ? { create: normalizedImages } : undefined,
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      brand: { select: { id: true, name: true, slug: true } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
    },
  });

  return formatProduct(product);
}

function normalizeImages(images) {
  if (!Array.isArray(images) || images.length === 0) return [];
  const hasPrimary = images.some((img) => img.isPrimary);
  return images.map((img, idx) => ({
    url: img.url,
    altText: img.altText ?? null,
    isPrimary: hasPrimary ? Boolean(img.isPrimary) : idx === 0,
    sortOrder: img.sortOrder ?? idx,
  }));
}

async function updateProduct(id, payload) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError('Product not found');
  }

  await ensureCategoryAndBrandExist(payload.categoryId, payload.brandId);

  const { images, ...fields } = payload;
  const data = { ...fields };

  if (payload.slug !== undefined) {
    data.slug = slugify(payload.slug);
  } else if (payload.name !== undefined && payload.name !== existing.name) {
    data.slug = slugify(payload.name);
  }

  const product = await prisma.$transaction(async (tx) => {
    if (images !== undefined) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      const normalized = normalizeImages(images);
      if (normalized.length > 0) {
        await tx.productImage.createMany({
          data: normalized.map((img) => ({ ...img, productId: id })),
        });
      }
    }

    return tx.product.update({
      where: { id },
      data,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
      },
    });
  });

  return formatProduct(product);
}

async function deleteProduct(id) {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { orderItems: true } } },
  });

  if (!existing) {
    throw new NotFoundError('Product not found');
  }

  if (existing._count.orderItems > 0) {
    throw new ConflictError(
      'Cannot delete a product with existing order history. Deactivate it with isActive: false instead.'
    );
  }

  await prisma.product.delete({ where: { id } });
  return { id };
}

module.exports = {
  listProducts,
  getProductByIdOrSlug,
  createProduct,
  updateProduct,
  deleteProduct,
  formatProduct,
};
