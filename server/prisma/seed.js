require('dotenv').config();
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seed() {
  console.log('Seeding CricketHub database...');

  const adminPasswordHash = await bcrypt.hash('Admin@1234', 10);
  const customerPasswordHash = await bcrypt.hash('Customer@1234', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@crickethub.pk' },
    update: {},
    create: {
      name: 'CricketHub Admin',
      email: 'admin@crickethub.pk',
      passwordHash: adminPasswordHash,
      phone: '+92-300-1111111',
      role: 'admin',
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'customer@crickethub.pk' },
    update: {},
    create: {
      name: 'Ali Raza',
      email: 'customer@crickethub.pk',
      passwordHash: customerPasswordHash,
      phone: '+92-300-2222222',
      role: 'customer',
    },
  });

  const customerTwo = await prisma.user.upsert({
    where: { email: 'zainab@crickethub.pk' },
    update: {},
    create: {
      name: 'Zainab Khan',
      email: 'zainab@crickethub.pk',
      passwordHash: customerPasswordHash,
      phone: '+92-300-3333333',
      role: 'customer',
    },
  });

  const categoriesData = [
    { name: 'Bats', slug: 'bats', description: 'English willow and Kashmir willow cricket bats' },
    { name: 'Balls', slug: 'balls', description: 'Leather match balls, white ball, pink ball, and tape balls' },
    { name: 'Pads', slug: 'pads', description: 'Lightweight batting and wicketkeeping leg guards' },
    { name: 'Gloves', slug: 'gloves', description: 'Pro batting and wicketkeeping gloves' },
    { name: 'Helmets', slug: 'helmets', description: 'Titanium and steel grille protective cricket helmets' },
    { name: 'Jerseys', slug: 'jerseys', description: 'Breathable match jerseys and training kits' },
    { name: 'Shoes', slug: 'shoes', description: 'Metal spike and rubber turf cricket shoes' },
    { name: 'Kit Bags', slug: 'kit-bags', description: 'Wheelie and duffle cricket kit bags' },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    categories[cat.slug] = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: cat,
    });
  }

  const brandsData = [
    { name: 'Kookaburra', slug: 'kookaburra', description: 'Australian heritage cricket equipment' },
    { name: 'Gray-Nicolls', slug: 'gray-nicolls', description: 'Classic English willow bats and gear' },
    { name: 'SG', slug: 'sg', description: 'Sanspareils Greenlands match-grade cricket gear' },
    { name: 'SS', slug: 'ss', description: 'Sareen Sports Ton series bats and protection' },
    { name: 'CA Sports', slug: 'ca-sports', description: 'Pakistani international cricket hardware' },
    { name: 'Gunn & Moore', slug: 'gunn-moore', description: 'Precision CNC-crafted English bats' },
    { name: 'Masuri', slug: 'masuri', description: 'Test-grade protective cricket helmets' },
    { name: 'Adidas', slug: 'adidas', description: 'High-performance cricket footwear and apparel' },
  ];

  const brands = {};
  for (const brand of brandsData) {
    brands[brand.slug] = await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: { name: brand.name, description: brand.description },
      create: brand,
    });
  }

  const productsData = [
    {
      name: 'Kookaburra Kahuna Pro English Willow Bat',
      slug: 'kookaburra-kahuna-pro-english-willow-bat',
      description: 'Grade 1 unbleached English willow bat engineered for all-round stroke makers with a balanced mid sweet spot.',
      price: 449.99,
      discount: 10,
      stock: 14,
      sizes: ['SH', 'LH', 'Harrow'],
      specs: {
        willowType: 'Grade 1 English Willow',
        weight: '1180g',
        sweetSpot: 'Mid',
        handle: '12-piece Sarawak Cane',
        edges: '38mm',
      },
      categorySlug: 'bats',
      brandSlug: 'kookaburra',
      soldCount: 28,
      images: [
        { url: 'https://images.crickethub.example/bats/kahuna-pro-1.jpg', altText: 'Kookaburra Kahuna Pro front', isPrimary: true, sortOrder: 0 },
        { url: 'https://images.crickethub.example/bats/kahuna-pro-2.jpg', altText: 'Kookaburra Kahuna Pro profile', isPrimary: false, sortOrder: 1 },
      ],
    },
    {
      name: 'Gray-Nicolls Classic Scoop Bat',
      slug: 'gray-nicolls-classic-scoop-bat',
      description: 'Iconic Gray-Nicolls power profile crafted from Grade 2 English willow with ultra-light pickup.',
      price: 329.0,
      discount: 5,
      stock: 3,
      sizes: ['SH', 'LH'],
      specs: {
        willowType: 'Grade 2 English Willow',
        weight: '1150g',
        sweetSpot: 'Mid-Low',
        handle: 'Semi-Oval Cane',
      },
      categorySlug: 'bats',
      brandSlug: 'gray-nicolls',
      soldCount: 19,
      images: [
        { url: 'https://images.crickethub.example/bats/gn-scoop-1.jpg', altText: 'Gray-Nicolls Classic Scoop', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'CA Plus 15000 Players Edition Bat',
      slug: 'ca-plus-15000-players-edition-bat',
      description: 'Hand-selected Sialkot-finished Grade 1 English willow bat built for explosive T20 boundary hitting.',
      price: 389.0,
      discount: 0,
      stock: 9,
      sizes: ['SH', 'LH'],
      specs: {
        willowType: 'Grade 1 English Willow',
        weight: '1210g',
        sweetSpot: 'Low-Mid',
        handle: 'Round Sarawak Cane',
      },
      categorySlug: 'bats',
      brandSlug: 'ca-sports',
      soldCount: 34,
      images: [
        { url: 'https://images.crickethub.example/bats/ca-15000-1.jpg', altText: 'CA Plus 15000', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'Kookaburra Turf Red Match Ball (4-Piece)',
      slug: 'kookaburra-turf-red-match-ball',
      description: 'Official 4-piece hand-stitched alum-tanned leather cricket ball suitable for 50-over and multi-day matches.',
      price: 49.5,
      discount: 0,
      stock: 42,
      sizes: ['Senior 156g', 'Junior 142g'],
      specs: {
        material: 'Alum-tanned Steer Hide',
        weight: '156g',
        construction: '4-Piece Hand Stitched',
        color: 'Red',
      },
      categorySlug: 'balls',
      brandSlug: 'kookaburra',
      soldCount: 65,
      images: [
        { url: 'https://images.crickethub.example/balls/kookaburra-turf-red.jpg', altText: 'Kookaburra Turf Red Ball', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'SG Test White Leather Match Ball',
      slug: 'sg-test-white-leather-match-ball',
      description: 'High-visibility white leather match ball designed for limited-overs day-night fixtures.',
      price: 44.0,
      discount: 10,
      stock: 25,
      sizes: ['Senior 156g'],
      specs: {
        material: 'Premium Alum-Tanned Leather',
        weight: '156g',
        construction: '4-Piece',
        color: 'White',
      },
      categorySlug: 'balls',
      brandSlug: 'sg',
      soldCount: 41,
      images: [
        { url: 'https://images.crickethub.example/balls/sg-white.jpg', altText: 'SG White Ball', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'SS Test Opener Batting Pads',
      slug: 'ss-test-opener-batting-pads',
      description: 'Ultra-lightweight high-density foam batting pads with cane rods and breathable mesh bolsters.',
      price: 94.0,
      discount: 15,
      stock: 16,
      sizes: ['Adult', 'Youth', 'Small Adult'],
      specs: {
        weight: '680g per pad',
        protection: 'High-Density Foam + Cane',
        facing: 'PU Wipe-Clean',
      },
      categorySlug: 'pads',
      brandSlug: 'ss',
      soldCount: 22,
      images: [
        { url: 'https://images.crickethub.example/pads/ss-test-opener.jpg', altText: 'SS Test Opener Pads', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'Gunn & Moore Prima 808 Batting Gloves',
      slug: 'gm-prima-808-batting-gloves',
      description: 'Pittards leather palm batting gloves featuring split-finger construction and HD foam impact bars.',
      price: 78.0,
      discount: 0,
      stock: 4,
      sizes: ['Adult', 'Large', 'Youth'],
      specs: {
        palm: 'Pittards Calf Leather',
        backhand: 'PU with Two-Piece Thumb',
        weight: '390g pair',
      },
      categorySlug: 'gloves',
      brandSlug: 'gunn-moore',
      soldCount: 30,
      images: [
        { url: 'https://images.crickethub.example/gloves/gm-prima-808.jpg', altText: 'GM Prima 808 Gloves', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'Masuri C-Line Titanium Helmet',
      slug: 'masuri-c-line-titanium-helmet',
      description: 'BS7928:2013 compliant helmet with titanium grille and halo reinforcement for international-grade protection.',
      price: 215.0,
      discount: 5,
      stock: 11,
      sizes: ['S', 'M', 'L', 'XL'],
      specs: {
        certification: 'BS7928:2013',
        grille: 'Titanium',
        weight: '790g',
        shell: 'ABS Impact Shell',
      },
      categorySlug: 'helmets',
      brandSlug: 'masuri',
      soldCount: 15,
      images: [
        { url: 'https://images.crickethub.example/helmets/masuri-titanium.jpg', altText: 'Masuri Titanium Helmet', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'Adidas Pro T20 Breathable Match Jersey',
      slug: 'adidas-pro-t20-match-jersey',
      description: 'Moisture-wicking AEROREADY cricket jersey built for peak ventilation during intense innings.',
      price: 54.0,
      discount: 0,
      stock: 32,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      specs: {
        fabric: '100% Recycled Polyester Mesh',
        fit: 'Athletic Cut',
        weight: '185g',
      },
      categorySlug: 'jerseys',
      brandSlug: 'adidas',
      soldCount: 50,
      images: [
        { url: 'https://images.crickethub.example/jerseys/adidas-t20.jpg', altText: 'Adidas T20 Jersey', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'Adidas Howzat Full-Spike Cricket Shoes',
      slug: 'adidas-howzat-full-spike-shoes',
      description: '11-stud full metal spike outsole with reinforced toe cap for fast bowlers and dynamic fielders.',
      price: 129.0,
      discount: 12,
      stock: 2,
      sizes: ['UK 8', 'UK 9', 'UK 10', 'UK 11'],
      specs: {
        outsole: '11 Metal Spikes',
        midsole: 'EVA Cushioning',
        weight: '385g per shoe',
      },
      categorySlug: 'shoes',
      brandSlug: 'adidas',
      soldCount: 27,
      images: [
        { url: 'https://images.crickethub.example/shoes/adidas-howzat.jpg', altText: 'Adidas Howzat Spike Shoes', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'Kookaburra Pro Wheelie 2.0 Kit Bag',
      slug: 'kookaburra-pro-wheelie-kit-bag',
      description: 'Heavy-duty 120L cricket kit bag with twin padded bat sleeves, ventilated shoe tunnel, and tractor wheels.',
      price: 139.0,
      discount: 8,
      stock: 8,
      sizes: ['120L Standard'],
      specs: {
        capacity: '120 Litres',
        dimensions: '98 x 38 x 36 cm',
        material: '600D Braided Polyester',
      },
      categorySlug: 'kit-bags',
      brandSlug: 'kookaburra',
      soldCount: 18,
      images: [
        { url: 'https://images.crickethub.example/bags/kookaburra-wheelie.jpg', altText: 'Kookaburra Wheelie Kit Bag', isPrimary: true, sortOrder: 0 },
      ],
    },
    {
      name: 'Gray-Nicolls Legend Limited Edition Bat',
      slug: 'gray-nicolls-legend-limited-edition-bat',
      description: 'Collector-grade Players Reserve English willow bat — currently sold out awaiting next seasonal drop.',
      price: 599.0,
      discount: 0,
      stock: 0,
      sizes: ['SH'],
      specs: {
        willowType: 'Players Reserve Grade 1+',
        weight: '1175g',
        sweetSpot: 'Mid',
      },
      categorySlug: 'bats',
      brandSlug: 'gray-nicolls',
      soldCount: 12,
      images: [
        { url: 'https://images.crickethub.example/bats/gn-legend.jpg', altText: 'Gray-Nicolls Legend Bat', isPrimary: true, sortOrder: 0 },
      ],
    },
  ];

  const productsBySlug = {};
  for (const item of productsData) {
    const { categorySlug, brandSlug, images, ...productFields } = item;
    const product = await prisma.product.upsert({
      where: { slug: productFields.slug },
      update: {
        ...productFields,
        categoryId: categories[categorySlug].id,
        brandId: brands[brandSlug].id,
      },
      create: {
        ...productFields,
        categoryId: categories[categorySlug].id,
        brandId: brands[brandSlug].id,
        images: {
          create: images,
        },
      },
      include: { images: true },
    });
    productsBySlug[product.slug] = product;
  }

  // Ensure customer has a default address
  const existingAddressCount = await prisma.address.count({ where: { userId: customer.id } });
  let primaryAddress;
  if (existingAddressCount === 0) {
    primaryAddress = await prisma.address.create({
      data: {
        userId: customer.id,
        label: 'Home',
        fullName: customer.name,
        phone: customer.phone,
        street: '42 Gaddafi Stadium Road, Gulberg III',
        city: 'Lahore',
        state: 'Punjab',
        postalCode: '54660',
        country: 'Pakistan',
        isDefault: true,
      },
    });
  } else {
    primaryAddress = await prisma.address.findFirst({ where: { userId: customer.id } });
  }

  // Seed one Delivered order + one Pending order if none exist yet
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0 && primaryAddress) {
    const kahuna = productsBySlug['kookaburra-kahuna-pro-english-willow-bat'];
    const turfBall = productsBySlug['kookaburra-turf-red-match-ball'];
    const jersey = productsBySlug['adidas-pro-t20-match-jersey'];

    const kahunaUnit = Number((449.99 * 0.9).toFixed(2));
    const ballUnit = 49.5;
    const deliveredSubtotal = Number((kahunaUnit + ballUnit * 2).toFixed(2));

    await prisma.order.create({
      data: {
        orderNumber: 'ORD-20261201-1001',
        userId: customer.id,
        addressId: primaryAddress.id,
        status: 'Delivered',
        paymentMethod: 'CARD',
        paymentStatus: 'Paid',
        paymentReference: 'SIM-CARD-1001',
        subtotal: deliveredSubtotal,
        shippingFee: 0,
        discountTotal: Number((449.99 - kahunaUnit).toFixed(2)),
        total: deliveredSubtotal,
        shippingAddress: {
          fullName: primaryAddress.fullName,
          phone: primaryAddress.phone,
          street: primaryAddress.street,
          city: primaryAddress.city,
          state: primaryAddress.state,
          postalCode: primaryAddress.postalCode,
          country: primaryAddress.country,
        },
        items: {
          create: [
            {
              productId: kahuna.id,
              productName: kahuna.name,
              originalPrice: 449.99,
              discount: 10,
              unitPrice: kahunaUnit,
              size: 'SH',
              quantity: 1,
              lineTotal: kahunaUnit,
            },
            {
              productId: turfBall.id,
              productName: turfBall.name,
              originalPrice: 49.5,
              discount: 0,
              unitPrice: 49.5,
              size: 'Senior 156g',
              quantity: 2,
              lineTotal: 99.0,
            },
          ],
        },
        statusHistory: {
          create: [
            { toStatus: 'Pending', changedById: customer.id, note: 'Order placed' },
            { fromStatus: 'Pending', toStatus: 'Processing', changedById: admin.id, note: 'Packed at warehouse' },
            { fromStatus: 'Processing', toStatus: 'Shipped', changedById: admin.id, note: 'Dispatched via courier' },
            { fromStatus: 'Shipped', toStatus: 'Delivered', changedById: admin.id, note: 'Delivered to customer' },
          ],
        },
      },
    });

    await prisma.order.create({
      data: {
        orderNumber: 'ORD-20261203-1002',
        userId: customerTwo.id,
        status: 'Pending',
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        subtotal: 54.0,
        shippingFee: 12.0,
        discountTotal: 0,
        total: 66.0,
        shippingAddress: {
          fullName: customerTwo.name,
          phone: customerTwo.phone,
          street: '18 Clifton Block 4',
          city: 'Karachi',
          state: 'Sindh',
          postalCode: '75600',
          country: 'Pakistan',
        },
        items: {
          create: [
            {
              productId: jersey.id,
              productName: jersey.name,
              originalPrice: 54.0,
              discount: 0,
              unitPrice: 54.0,
              size: 'M',
              quantity: 1,
              lineTotal: 54.0,
            },
          ],
        },
        statusHistory: {
          create: [{ toStatus: 'Pending', changedById: customerTwo.id, note: 'Order placed' }],
        },
      },
    });

    // Seed verified review for Kookaburra Kahuna Pro
    await prisma.review.create({
      data: {
        userId: customer.id,
        productId: kahuna.id,
        rating: 5,
        title: 'Unmatched ping and balance',
        comment: 'The Grade 1 English willow feels super crisp right out of the cover. Knocking-in was effortless.',
        isVerifiedPurchase: true,
      },
    });

    await prisma.product.update({
      where: { id: kahuna.id },
      data: { averageRating: 5, reviewCount: 1 },
    });
  }

  console.log('Seed completed successfully.');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
