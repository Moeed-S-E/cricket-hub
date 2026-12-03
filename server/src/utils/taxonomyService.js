const { z } = require('zod');
const prisma = require('../config/prisma');
const { slugify } = require('./slugify');
const { NotFoundError, ConflictError } = require('./ApiError');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const idParamSchema = z.object({
  id: z.string().uuid('Invalid identifier format'),
});

/**
 * Shared Prisma ORM CRUD factory for catalogue taxonomies (categories and brands).
 */
function createTaxonomyService({ modelName, label, imageField }) {
  const delegate = prisma[modelName];

  async function list() {
    return delegate.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
  }

  async function getByIdOrSlug(idOrSlug) {
    const where = UUID_REGEX.test(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug };
    const record = await delegate.findUnique({
      where,
      include: {
        _count: {
          select: { products: true },
        },
      },
    });

    if (!record) {
      throw new NotFoundError(`${label} not found`);
    }
    return record;
  }

  async function create(payload) {
    const slug = payload.slug ? slugify(payload.slug) : slugify(payload.name);
    const existing = await delegate.findFirst({
      where: {
        OR: [{ name: { equals: payload.name, mode: 'insensitive' } }, { slug }],
      },
    });
    if (existing) {
      throw new ConflictError(`${label} with this name or slug already exists`);
    }

    const data = {
      name: payload.name,
      slug,
      description: payload.description ?? null,
    };
    if (payload[imageField] !== undefined) {
      data[imageField] = payload[imageField];
    }

    return delegate.create({ data });
  }

  async function update(id, payload) {
    const existing = await delegate.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError(`${label} not found`);
    }

    const data = {};
    if (payload.name !== undefined) data.name = payload.name;
    if (payload.slug !== undefined) {
      data.slug = slugify(payload.slug);
    } else if (payload.name !== undefined && payload.name !== existing.name) {
      data.slug = slugify(payload.name);
    }
    if (payload.description !== undefined) data.description = payload.description;
    if (payload[imageField] !== undefined) data[imageField] = payload[imageField];

    return delegate.update({
      where: { id },
      data,
    });
  }

  async function remove(id) {
    const existing = await delegate.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) {
      throw new NotFoundError(`${label} not found`);
    }
    if (existing._count.products > 0) {
      throw new ConflictError(
        `Cannot delete ${label.toLowerCase()} while ${existing._count.products} product(s) still reference it`
      );
    }

    await delegate.delete({ where: { id } });
    return { id };
  }

  return {
    list,
    getByIdOrSlug,
    create,
    update,
    remove,
  };
}

module.exports = {
  createTaxonomyService,
  idParamSchema,
  UUID_REGEX,
};
