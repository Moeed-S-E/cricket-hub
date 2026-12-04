const env = require('../config/env');

const jsonContent = (schema) => ({
  'application/json': { schema },
});

const successRef = (dataSchema, includeMeta = false) => ({
  type: 'object',
  properties: {
    success: { type: 'boolean', example: true },
    message: { type: 'string', example: 'Success' },
    ...(dataSchema ? { data: dataSchema } : {}),
    ...(includeMeta ? { meta: { $ref: '#/components/schemas/PaginationMeta' } } : {}),
  },
});

const errorResponses = {
  400: {
    description: 'Bad Request / Business Rule Error',
    content: jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
  },
  401: {
    description: 'Unauthorized (Missing or invalid JWT)',
    content: jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
  },
  403: {
    description: 'Forbidden (Insufficient role or blocked account)',
    content: jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
  },
  404: {
    description: 'Resource Not Found',
    content: jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
  },
  422: {
    description: 'Validation Error (Per-field details)',
    content: jsonContent({ $ref: '#/components/schemas/ErrorResponse' }),
  },
};

const pathParam = (name, description, format = 'uuid') => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: format ? { type: 'string', format } : { type: 'string' },
});

const queryParam = (name, schema, description) => ({
  name,
  in: 'query',
  required: false,
  description,
  schema,
});

const paginationParams = [
  queryParam('page', { type: 'integer', minimum: 1, default: 1 }, 'Page number'),
  queryParam('limit', { type: 'integer', minimum: 1, maximum: 100, default: 12 }, 'Items per page'),
];

const bearerSecurity = [{ BearerAuth: [] }];

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CricketHub E-Commerce REST API',
    version: '1.0.0',
    description:
      'Backend REST API for CricketHub cricket equipment store built with Express 5, Prisma ORM, PostgreSQL, Zod validation, and JWT authentication.',
  },
  servers: [
    {
      url: `${process.env.RENDER_EXTERNAL_URL || process.env.PUBLIC_API_URL || `http://localhost:${env.port}`}/api/v1`,
      description: process.env.RENDER_EXTERNAL_URL ? 'Production Server (v1)' : 'Local Development Server (v1)',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service and database health checks' },
    { name: 'Auth', description: 'Registration, login, logout, and session check' },
    { name: 'Categories', description: 'Cricket equipment categories' },
    { name: 'Brands', description: 'Cricket brands' },
    { name: 'Products', description: 'Product catalogue with search, filter, sort, pagination, and admin CRUD' },
    { name: 'Cart', description: 'Persistent user shopping cart and guest cart sync' },
    { name: 'Orders', description: 'Transactional checkout, order history, and Pending order cancellation' },
    { name: 'Wishlist', description: 'Customer saved wishlist items' },
    { name: 'Reviews', description: 'Verified-purchase product ratings and reviews' },
    { name: 'Profile', description: 'Customer profile, saved addresses, and customer dashboard' },
    { name: 'Admin', description: 'Admin analytics dashboard, order management, user moderation, and low-stock alerts' },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Paste JWT obtained from /auth/login or /auth/register',
      },
      CookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'token',
      },
    },
    schemas: {
      PaginationMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 12 },
          total: { type: 'integer', example: 12 },
          totalPages: { type: 'integer', example: 1 },
          hasNextPage: { type: 'boolean', example: false },
          hasPrevPage: { type: 'boolean', example: false },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Please check your input and try again' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    location: { type: 'string', example: 'body' },
                    field: { type: 'string', example: 'email' },
                    message: { type: 'string', example: 'Please enter a valid email address' },
                  },
                },
              },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Ali Raza' },
          email: { type: 'string', format: 'email', example: 'customer@crickethub.pk' },
          phone: { type: 'string', example: '+92-300-2222222' },
          role: { type: 'string', enum: ['customer', 'admin'] },
          isBlocked: { type: 'boolean', example: false },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      TaxonomyInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'Wicketkeeping Gear' },
          slug: { type: 'string', example: 'wicketkeeping-gear' },
          description: { type: 'string', nullable: true },
          imageUrl: { type: 'string', format: 'uri', nullable: true },
        },
      },
      BrandInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'Kookaburra' },
          slug: { type: 'string', example: 'kookaburra' },
          description: { type: 'string', nullable: true },
          logoUrl: { type: 'string', format: 'uri', nullable: true },
        },
      },
      ProductInput: {
        type: 'object',
        required: ['name', 'description', 'price', 'stock', 'categoryId', 'brandId'],
        properties: {
          name: { type: 'string', example: 'Kookaburra Kahuna Pro Bat' },
          slug: { type: 'string' },
          description: { type: 'string', example: 'Grade 1 English willow cricket bat.' },
          price: { type: 'number', example: 449.99 },
          discount: { type: 'number', minimum: 0, maximum: 100, default: 0, example: 10 },
          stock: { type: 'integer', minimum: 0, example: 14 },
          sizes: { type: 'array', items: { type: 'string' }, example: ['SH', 'LH'] },
          specs: {
            type: 'object',
            additionalProperties: true,
            example: { willowType: 'Grade 1 English Willow', weight: '1180g' },
          },
          isActive: { type: 'boolean', default: true },
          categoryId: { type: 'string', format: 'uuid' },
          brandId: { type: 'string', format: 'uuid' },
          images: {
            type: 'array',
            items: {
              type: 'object',
              required: ['url'],
              properties: {
                url: { type: 'string', format: 'uri' },
                altText: { type: 'string', nullable: true },
                isPrimary: { type: 'boolean', default: false },
                sortOrder: { type: 'integer', default: 0 },
              },
            },
          },
        },
      },
      ShippingAddress: {
        type: 'object',
        required: ['fullName', 'phone', 'street', 'city', 'state', 'postalCode'],
        properties: {
          fullName: { type: 'string', example: 'Ali Raza' },
          phone: { type: 'string', example: '+92-300-2222222' },
          street: { type: 'string', example: '42 Gaddafi Stadium Road' },
          city: { type: 'string', example: 'Lahore' },
          state: { type: 'string', example: 'Punjab' },
          postalCode: { type: 'string', example: '54660' },
          country: { type: 'string', default: 'Pakistan' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'API & database health check',
        responses: {
          200: { description: 'Healthy', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
    },

    // AUTH
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account',
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['name', 'email', 'password', 'phone'],
            properties: {
              name: { type: 'string', example: 'Babar Azam' },
              email: { type: 'string', format: 'email', example: 'babar@crickethub.pk' },
              password: { type: 'string', minLength: 8, example: 'Secret@1234' },
              phone: { type: 'string', example: '+92-300-5555555' },
            },
          }),
        },
        responses: {
          201: { description: 'Registered successfully', content: jsonContent(successRef({ type: 'object' })) },
          409: errorResponses[400],
          422: errorResponses[422],
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate with email & password and obtain JWT',
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['email', 'password'],
            properties: {
              email: { type: 'string', format: 'email', example: 'admin@crickethub.pk' },
              password: { type: 'string', example: 'Admin@1234' },
            },
          }),
        },
        responses: {
          200: { description: 'Login successful', content: jsonContent(successRef({ type: 'object' })) },
          401: errorResponses[401],
          403: errorResponses[403],
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Clear auth cookie',
        responses: {
          200: { description: 'Logged out', content: jsonContent(successRef()) },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        security: bearerSecurity,
        responses: {
          200: { description: 'Current user', content: jsonContent(successRef({ type: 'object' })) },
          401: errorResponses[401],
        },
      },
    },

    // CATEGORIES
    '/categories': {
      get: {
        tags: ['Categories'],
        summary: 'List all categories with product counts',
        responses: {
          200: { description: 'Category list', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
      post: {
        tags: ['Categories'],
        summary: 'Create a category (Admin)',
        security: bearerSecurity,
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/TaxonomyInput' }) },
        responses: {
          201: { description: 'Created', content: jsonContent(successRef({ type: 'object' })) },
          401: errorResponses[401],
          403: errorResponses[403],
        },
      },
    },
    '/categories/{idOrSlug}': {
      get: {
        tags: ['Categories'],
        summary: 'Get category by ID or slug',
        parameters: [pathParam('idOrSlug', 'Category UUID or slug', null)],
        responses: {
          200: { description: 'Category details', content: jsonContent(successRef({ type: 'object' })) },
          404: errorResponses[404],
        },
      },
    },
    '/categories/{id}': {
      patch: {
        tags: ['Categories'],
        summary: 'Update category (Admin)',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Category UUID')],
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/TaxonomyInput' }) },
        responses: {
          200: { description: 'Updated', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Delete category (Admin)',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Category UUID')],
        responses: {
          200: { description: 'Deleted', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
    },

    // BRANDS
    '/brands': {
      get: {
        tags: ['Brands'],
        summary: 'List all brands with product counts',
        responses: {
          200: { description: 'Brand list', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
      post: {
        tags: ['Brands'],
        summary: 'Create a brand (Admin)',
        security: bearerSecurity,
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/BrandInput' }) },
        responses: {
          201: { description: 'Created', content: jsonContent(successRef({ type: 'object' })) },
          401: errorResponses[401],
          403: errorResponses[403],
        },
      },
    },
    '/brands/{idOrSlug}': {
      get: {
        tags: ['Brands'],
        summary: 'Get brand by ID or slug',
        parameters: [pathParam('idOrSlug', 'Brand UUID or slug', null)],
        responses: {
          200: { description: 'Brand details', content: jsonContent(successRef({ type: 'object' })) },
          404: errorResponses[404],
        },
      },
    },
    '/brands/{id}': {
      patch: {
        tags: ['Brands'],
        summary: 'Update brand (Admin)',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Brand UUID')],
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/BrandInput' }) },
        responses: {
          200: { description: 'Updated', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['Brands'],
        summary: 'Delete brand (Admin)',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Brand UUID')],
        responses: {
          200: { description: 'Deleted', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
    },

    // PRODUCTS
    '/products': {
      get: {
        tags: ['Products'],
        summary: 'Browse, search, filter, sort, and paginate products',
        parameters: [
          queryParam('search', { type: 'string' }, 'Search across name, description, brand, and category'),
          queryParam('q', { type: 'string' }, 'Alias for search'),
          queryParam('category', { type: 'string' }, 'Category UUID or slug (comma-separated allowed)'),
          queryParam('brand', { type: 'string' }, 'Brand UUID or slug (comma-separated allowed)'),
          queryParam('minPrice', { type: 'number', minimum: 0 }, 'Minimum price'),
          queryParam('maxPrice', { type: 'number', minimum: 0 }, 'Maximum price'),
          queryParam('size', { type: 'string' }, 'Exact size filter (e.g. SH, M, UK 9)'),
          queryParam('minRating', { type: 'number', minimum: 0, maximum: 5 }, 'Minimum average rating'),
          queryParam('inStock', { type: 'string', enum: ['true', 'false'] }, 'Filter in-stock products only'),
          queryParam('includeInactive', { type: 'string', enum: ['true', 'false'] }, 'Admin only: include inactive products'),
          queryParam(
            'sort',
            { type: 'string', enum: ['newest', 'price_asc', 'price_desc', 'top_rated', 'rating', 'popular', 'popularity'], default: 'newest' },
            'Sort order'
          ),
          ...paginationParams,
        ],
        responses: {
          200: { description: 'Paginated product list', content: jsonContent(successRef({ type: 'object' }, true)) },
          400: errorResponses[400],
        },
      },
      post: {
        tags: ['Products'],
        summary: 'Create a product (Admin)',
        security: bearerSecurity,
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ProductInput' }) },
        responses: {
          201: { description: 'Product created', content: jsonContent(successRef({ type: 'object' })) },
          401: errorResponses[401],
          403: errorResponses[403],
          422: errorResponses[422],
        },
      },
    },
    '/products/{idOrSlug}': {
      get: {
        tags: ['Products'],
        summary: 'Get full product details, images, specs, stock status, and reviews',
        parameters: [pathParam('idOrSlug', 'Product UUID or slug', null)],
        responses: {
          200: { description: 'Product details', content: jsonContent(successRef({ type: 'object' })) },
          404: errorResponses[404],
        },
      },
    },
    '/products/{id}': {
      patch: {
        tags: ['Products'],
        summary: 'Update product (Admin)',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Product UUID')],
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ProductInput' }) },
        responses: {
          200: { description: 'Product updated', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['Products'],
        summary: 'Delete product (Admin)',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Product UUID')],
        responses: {
          200: { description: 'Product deleted', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
    },

    // CART
    '/cart': {
      get: {
        tags: ['Cart'],
        summary: 'Get persisted user cart with calculated totals',
        security: bearerSecurity,
        responses: {
          200: { description: 'User cart', content: jsonContent(successRef({ type: 'object' })) },
          401: errorResponses[401],
        },
      },
      delete: {
        tags: ['Cart'],
        summary: 'Clear all items in cart',
        security: bearerSecurity,
        responses: {
          200: { description: 'Cart cleared', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
    },
    '/cart/items': {
      post: {
        tags: ['Cart'],
        summary: 'Add item to cart (validates size & stock)',
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['productId', 'quantity'],
            properties: {
              productId: { type: 'string', format: 'uuid' },
              size: { type: 'string', example: 'SH' },
              quantity: { type: 'integer', minimum: 1, maximum: 99, example: 1 },
            },
          }),
        },
        responses: {
          201: { description: 'Item added', content: jsonContent(successRef({ type: 'object' })) },
          400: errorResponses[400],
        },
      },
    },
    '/cart/items/{itemId}': {
      patch: {
        tags: ['Cart'],
        summary: 'Update cart item quantity (0 removes item)',
        security: bearerSecurity,
        parameters: [pathParam('itemId', 'Cart item UUID')],
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['quantity'],
            properties: { quantity: { type: 'integer', minimum: 0, maximum: 99, example: 2 } },
          }),
        },
        responses: {
          200: { description: 'Cart updated', content: jsonContent(successRef({ type: 'object' })) },
          400: errorResponses[400],
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['Cart'],
        summary: 'Remove item from cart',
        security: bearerSecurity,
        parameters: [pathParam('itemId', 'Cart item UUID')],
        responses: {
          200: { description: 'Item removed', content: jsonContent(successRef({ type: 'object' })) },
          404: errorResponses[404],
        },
      },
    },
    '/cart/sync': {
      post: {
        tags: ['Cart'],
        summary: 'Merge guest Redux cart items into persisted DB cart',
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['items'],
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['productId', 'quantity'],
                  properties: {
                    productId: { type: 'string', format: 'uuid' },
                    size: { type: 'string' },
                    quantity: { type: 'integer', minimum: 1 },
                  },
                },
              },
            },
          }),
        },
        responses: {
          200: { description: 'Cart synchronized', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
    },

    // ORDERS
    '/orders': {
      post: {
        tags: ['Orders'],
        summary: 'Transactional checkout (deducts stock, creates order & clears cart)',
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['paymentMethod'],
            properties: {
              addressId: { type: 'string', format: 'uuid' },
              shippingAddress: { $ref: '#/components/schemas/ShippingAddress' },
              saveAddress: { type: 'boolean', default: false },
              addressLabel: { type: 'string', example: 'Home' },
              paymentMethod: { type: 'string', enum: ['COD', 'CARD'] },
              cardDetails: {
                type: 'object',
                properties: {
                  cardHolderName: { type: 'string' },
                  cardNumber: { type: 'string', example: '4242424242424242' },
                  expiryMonth: { type: 'integer', example: 12 },
                  expiryYear: { type: 'integer', example: 2029 },
                  cvv: { type: 'string', example: '123' },
                },
              },
              notes: { type: 'string' },
            },
          }),
        },
        responses: {
          201: { description: 'Order placed', content: jsonContent(successRef({ type: 'object' })) },
          400: errorResponses[400],
          422: errorResponses[422],
        },
      },
      get: {
        tags: ['Orders'],
        summary: 'List authenticated customer order history',
        security: bearerSecurity,
        parameters: [
          queryParam('status', { type: 'string', enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] }, 'Filter by order status'),
          ...paginationParams,
        ],
        responses: {
          200: { description: 'Order history', content: jsonContent(successRef({ type: 'object' }, true)) },
        },
      },
    },
    '/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Get order details by UUID or orderNumber',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Order UUID or orderNumber (e.g. ORD-20261201-1001)', null)],
        responses: {
          200: { description: 'Order details', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
    },
    '/orders/{id}/cancel': {
      post: {
        tags: ['Orders'],
        summary: 'Cancel Pending order and restore product stock',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Order UUID or orderNumber', null)],
        requestBody: {
          content: jsonContent({
            type: 'object',
            properties: { reason: { type: 'string', example: 'Ordered wrong size' } },
          }),
        },
        responses: {
          200: { description: 'Order cancelled and stock restored', content: jsonContent(successRef({ type: 'object' })) },
          400: errorResponses[400],
        },
      },
    },

    // WISHLIST
    '/wishlist': {
      get: {
        tags: ['Wishlist'],
        summary: 'Get saved wishlist items',
        security: bearerSecurity,
        responses: {
          200: { description: 'Wishlist items', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
      post: {
        tags: ['Wishlist'],
        summary: 'Add product to wishlist',
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['productId'],
            properties: { productId: { type: 'string', format: 'uuid' } },
          }),
        },
        responses: {
          201: { description: 'Added to wishlist', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
    },
    '/wishlist/{productId}': {
      delete: {
        tags: ['Wishlist'],
        summary: 'Remove product from wishlist',
        security: bearerSecurity,
        parameters: [pathParam('productId', 'Product UUID')],
        responses: {
          200: { description: 'Removed from wishlist', content: jsonContent(successRef({ type: 'object' })) },
          404: errorResponses[404],
        },
      },
    },

    // REVIEWS
    '/products/{productId}/reviews': {
      get: {
        tags: ['Reviews'],
        summary: 'List paginated reviews for a product',
        parameters: [pathParam('productId', 'Product UUID'), ...paginationParams],
        responses: {
          200: { description: 'Product reviews', content: jsonContent(successRef({ type: 'object' }, true)) },
          404: errorResponses[404],
        },
      },
      post: {
        tags: ['Reviews'],
        summary: 'Submit verified-purchase review & recalculate product rating',
        security: bearerSecurity,
        parameters: [pathParam('productId', 'Product UUID')],
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['rating', 'comment'],
            properties: {
              rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
              title: { type: 'string', example: 'Fantastic willow' },
              comment: { type: 'string', example: 'Great balance and crisp middle.' },
            },
          }),
        },
        responses: {
          201: { description: 'Review created', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
        },
      },
    },
    '/reviews/{reviewId}': {
      patch: {
        tags: ['Reviews'],
        summary: 'Edit own review & recalculate product rating',
        security: bearerSecurity,
        parameters: [pathParam('reviewId', 'Review UUID')],
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            properties: {
              rating: { type: 'integer', minimum: 1, maximum: 5 },
              title: { type: 'string' },
              comment: { type: 'string' },
            },
          }),
        },
        responses: {
          200: { description: 'Review updated', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['Reviews'],
        summary: 'Delete review (owner or admin) & recalculate product rating',
        security: bearerSecurity,
        parameters: [pathParam('reviewId', 'Review UUID')],
        responses: {
          200: { description: 'Review deleted', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
    },

    // PROFILE & ADDRESSES
    '/profile': {
      get: {
        tags: ['Profile'],
        summary: 'Get user profile and saved addresses',
        security: bearerSecurity,
        responses: {
          200: { description: 'Profile data', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
      patch: {
        tags: ['Profile'],
        summary: 'Update user name, phone, or password',
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            properties: {
              name: { type: 'string' },
              phone: { type: 'string' },
              currentPassword: { type: 'string' },
              newPassword: { type: 'string', minLength: 8 },
            },
          }),
        },
        responses: {
          200: { description: 'Profile updated', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
    },
    '/profile/dashboard': {
      get: {
        tags: ['Profile'],
        summary: 'Get customer dashboard summary (recent orders, stats, wishlist)',
        security: bearerSecurity,
        responses: {
          200: { description: 'Customer dashboard', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
    },
    '/profile/addresses': {
      get: {
        tags: ['Profile'],
        summary: 'List saved shipping addresses',
        security: bearerSecurity,
        responses: {
          200: { description: 'Address list', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
      post: {
        tags: ['Profile'],
        summary: 'Save a new shipping address',
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: jsonContent({
            allOf: [
              { $ref: '#/components/schemas/ShippingAddress' },
              {
                type: 'object',
                properties: {
                  label: { type: 'string', example: 'Home' },
                  isDefault: { type: 'boolean', default: false },
                },
              },
            ],
          }),
        },
        responses: {
          201: { description: 'Address saved', content: jsonContent(successRef({ type: 'object' })) },
        },
      },
    },
    '/profile/addresses/{addressId}': {
      patch: {
        tags: ['Profile'],
        summary: 'Update saved address',
        security: bearerSecurity,
        parameters: [pathParam('addressId', 'Address UUID')],
        requestBody: { required: true, content: jsonContent({ $ref: '#/components/schemas/ShippingAddress' }) },
        responses: {
          200: { description: 'Address updated', content: jsonContent(successRef({ type: 'object' })) },
          404: errorResponses[404],
        },
      },
      delete: {
        tags: ['Profile'],
        summary: 'Delete saved address',
        security: bearerSecurity,
        parameters: [pathParam('addressId', 'Address UUID')],
        responses: {
          200: { description: 'Address deleted', content: jsonContent(successRef({ type: 'object' })) },
          404: errorResponses[404],
        },
      },
    },

    // ADMIN
    '/admin/dashboard': {
      get: {
        tags: ['Admin'],
        summary: 'Get admin analytics dashboard (revenue, orders by status, revenue trend, top sellers, low stock)',
        security: bearerSecurity,
        parameters: [
          queryParam('days', { type: 'integer', minimum: 1, maximum: 365, default: 30 }, 'Window for revenue trend & new users'),
          queryParam('lowStockThreshold', { type: 'integer', minimum: 0, maximum: 1000 }, 'Override default low-stock threshold'),
        ],
        responses: {
          200: { description: 'Admin dashboard metrics', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
        },
      },
    },
    '/admin/orders': {
      get: {
        tags: ['Admin'],
        summary: 'Search, filter, sort, and paginate all store orders',
        security: bearerSecurity,
        parameters: [
          queryParam('search', { type: 'string' }, 'Order number, customer name, or customer email'),
          queryParam('status', { type: 'string', enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] }, 'Filter by status'),
          queryParam('paymentMethod', { type: 'string', enum: ['COD', 'CARD'] }, 'Filter by payment method'),
          queryParam('paymentStatus', { type: 'string', enum: ['Pending', 'Paid', 'Failed', 'Refunded'] }, 'Filter by payment status'),
          queryParam('startDate', { type: 'string', format: 'date-time' }, 'Start date ISO string'),
          queryParam('endDate', { type: 'string', format: 'date-time' }, 'End date ISO string'),
          queryParam('sort', { type: 'string', enum: ['newest', 'oldest', 'total_desc', 'total_asc'], default: 'newest' }, 'Sort order'),
          ...paginationParams,
        ],
        responses: {
          200: { description: 'Admin order list', content: jsonContent(successRef({ type: 'object' }, true)) },
          403: errorResponses[403],
        },
      },
    },
    '/admin/orders/{id}/status': {
      patch: {
        tags: ['Admin'],
        summary: 'Update order status (restores stock on Cancelled, logs status history)',
        security: bearerSecurity,
        parameters: [pathParam('id', 'Order UUID or orderNumber', null)],
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            required: ['status'],
            properties: {
              status: { type: 'string', enum: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'] },
              note: { type: 'string', example: 'Dispatched via TCS' },
            },
          }),
        },
        responses: {
          200: { description: 'Status updated', content: jsonContent(successRef({ type: 'object' })) },
          400: errorResponses[400],
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
    },
    '/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'List, search, and filter users',
        security: bearerSecurity,
        parameters: [
          queryParam('search', { type: 'string' }, 'Search by name, email, or phone'),
          queryParam('role', { type: 'string', enum: ['customer', 'admin'] }, 'Filter by role'),
          queryParam('isBlocked', { type: 'string', enum: ['true', 'false'] }, 'Filter by blocked status'),
          ...paginationParams,
        ],
        responses: {
          200: { description: 'User list', content: jsonContent(successRef({ type: 'object' }, true)) },
          403: errorResponses[403],
        },
      },
    },
    '/admin/users/{id}': {
      patch: {
        tags: ['Admin'],
        summary: 'Block/unblock user or change user role',
        security: bearerSecurity,
        parameters: [pathParam('id', 'User UUID')],
        requestBody: {
          required: true,
          content: jsonContent({
            type: 'object',
            properties: {
              isBlocked: { type: 'boolean' },
              role: { type: 'string', enum: ['customer', 'admin'] },
            },
          }),
        },
        responses: {
          200: { description: 'User updated', content: jsonContent(successRef({ type: 'object' })) },
          400: errorResponses[400],
          403: errorResponses[403],
        },
      },
    },
    '/admin/low-stock': {
      get: {
        tags: ['Admin'],
        summary: 'Get low-stock inventory alerts',
        security: bearerSecurity,
        parameters: [
          queryParam('threshold', { type: 'integer', minimum: 0, maximum: 1000 }, 'Stock threshold (default 5)'),
          ...paginationParams,
        ],
        responses: {
          200: { description: 'Low-stock products', content: jsonContent(successRef({ type: 'object' }, true)) },
          403: errorResponses[403],
        },
      },
    },
    '/admin/reviews': {
      get: {
        tags: ['Admin'],
        summary: 'List reviews for moderation',
        security: bearerSecurity,
        parameters: [
          queryParam('search', { type: 'string' }, 'Search review text, user name, or product name'),
          queryParam('productId', { type: 'string', format: 'uuid' }, 'Filter by productId'),
          queryParam('rating', { type: 'integer', minimum: 1, maximum: 5 }, 'Filter by star rating'),
          ...paginationParams,
        ],
        responses: {
          200: { description: 'Moderation review list', content: jsonContent(successRef({ type: 'object' }, true)) },
          403: errorResponses[403],
        },
      },
    },
    '/admin/reviews/{reviewId}': {
      delete: {
        tags: ['Admin'],
        summary: 'Delete an inappropriate review & recalculate product rating',
        security: bearerSecurity,
        parameters: [pathParam('reviewId', 'Review UUID')],
        responses: {
          200: { description: 'Review deleted', content: jsonContent(successRef({ type: 'object' })) },
          403: errorResponses[403],
          404: errorResponses[404],
        },
      },
    },
  },
};

module.exports = openApiSpec;
