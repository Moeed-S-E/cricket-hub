require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ─── Product images ──────────────────────────────────────────────────────────
// Source: Cloudinary (when CLOUDINARY_* env vars are set), otherwise the local
// <repo>/products folder served by the API at /products.
const PRODUCTS_DIR = path.resolve(__dirname, '../../products');
const IMAGE_BASE_URL = (process.env.PUBLIC_API_URL || `http://localhost:${process.env.PORT || 5000}`).replace(/\/$/, '');
const MAX_IMAGES_PER_PRODUCT = 5;
// Category slug -> image folders holding its images (same names locally and on Cloudinary)
const CATEGORY_FOLDERS = {
  bats: ['bats'],
  balls: ['balls'],
  'batting-pads': ['pad'],
  'batting-gloves': ['gloves', 'pad'],
  helmets: ['helmet'],
  clothing: ['clothing'],
  shoes: ['shoes'],
  bags: ['bags'],
  'cricket-kits': ['KIT'],
  stumps: ['stumps'],
};
// Cloudinary folder holding the category sub-folders (e.g. circ/products/bats/01)
const CLOUDINARY_PREFIX = (process.env.CLOUDINARY_FOLDER || 'circ/products').replace(/\/?$/, '/');
const KNOWN_FOLDERS = [...new Set(Object.values(CATEGORY_FOLDERS).flat())];
// Files in the "pad" folder named like gloves belong to gloves, not pads
const PAD_FOLDER_GLOVE_RE = /^(gloves|globse)/i;
// Skip duplicate copies such as "x - Copy", "x (1)", "x_1"
const DUPLICATE_RE = /( - Copy| \(\d+\)|_\d+)$/i;

// folder -> [{ name, url }] sorted by name
let imageIndex = {};

function localImageUrl(file) {
  return `${IMAGE_BASE_URL}/products/${file.split('/').map(encodeURIComponent).join('/')}`;
}

function indexLocalImages() {
  const index = {};
  for (const folder of KNOWN_FOLDERS) {
    const dir = path.join(PRODUCTS_DIR, folder);
    if (!fs.existsSync(dir)) continue;
    index[folder] = fs
      .readdirSync(dir)
      .filter((file) => /\.(webp|jpe?g|png)$/i.test(file))
      .map((file) => ({ name: file.replace(/\.\w+$/, ''), url: localImageUrl(`${folder}/${file}`) }));
  }
  return index;
}

async function indexCloudinaryImages() {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  const auth = Buffer.from(`${key}:${secret}`).toString('base64');
  const byLower = Object.fromEntries(KNOWN_FOLDERS.map((f) => [f.toLowerCase(), f]));
  const index = {};
  let cursor;
  let total = 0;
  do {
    const params = new URLSearchParams({ max_results: '500', prefix: CLOUDINARY_PREFIX });
    if (cursor) params.set('next_cursor', cursor);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/resources/image/upload?${params}`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) throw new Error(`Cloudinary API ${res.status}: ${await res.text()}`);
    const data = await res.json();
    for (const r of data.resources) {
      total += 1;
      // public_id looks like "<optional/root>/<folder>/<name>"; find the known folder segment
      const parts = r.public_id.split('/');
      const name = parts[parts.length - 1];
      const folder = parts.slice(0, -1).map((p) => byLower[p.toLowerCase()]).filter(Boolean).pop();
      if (!folder) continue;
      (index[folder] ||= []).push({ name, url: r.secure_url });
    }
    cursor = data.next_cursor;
  } while (cursor);
  console.log(`Cloudinary: indexed ${total} images from cloud "${cloud}".`);
  return index;
}

async function loadImageIndex() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
    imageIndex = await indexCloudinaryImages();
  } else {
    console.warn('CLOUDINARY_* env vars not set; using local /products images.');
    imageIndex = indexLocalImages();
  }
  for (const list of Object.values(imageIndex)) list.sort((a, b) => a.name.localeCompare(b.name));
}

// Returns [{ name, url }] for a category
function listCategoryImages(categorySlug) {
  const files = [];
  for (const folder of CATEGORY_FOLDERS[categorySlug] || []) {
    for (const img of imageIndex[folder] || []) {
      if (DUPLICATE_RE.test(img.name)) continue;
      const isGloveFile = folder === 'pad' && PAD_FOLDER_GLOVE_RE.test(img.name);
      if (folder === 'pad' && categorySlug === 'batting-pads' && isGloveFile) continue;
      if (folder === 'pad' && categorySlug === 'batting-gloves' && !isGloveFile) continue;
      files.push(img);
    }
  }
  return files;
}

// Split a category's images evenly across its products (disjoint sets)
function buildImageMap(productsData) {
  const map = {};
  const bySlug = {};
  for (const p of productsData) (bySlug[p.categorySlug] ||= []).push(p);
  for (const [categorySlug, items] of Object.entries(bySlug)) {
    const files = listCategoryImages(categorySlug);
    const perProduct = Math.min(MAX_IMAGES_PER_PRODUCT, Math.floor(files.length / items.length));
    if (perProduct < 1) continue;
    items.forEach((item, i) => {
      map[item.slug] = files.slice(i * perProduct, (i + 1) * perProduct).map((img, sortOrder) => ({
        url: img.url,
        altText: `${item.name} - image ${sortOrder + 1}`,
        isPrimary: sortOrder === 0,
        sortOrder,
      }));
    });
  }
  return map;
}

async function seed() {
  console.log('Seeding CricketHub database...');
  await loadImageIndex();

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

  // Categories follow the reference CricketWeapon store (Accessories omitted: no products/images)
  const categoriesData = [
    { name: 'Bats', slug: 'bats', description: 'English willow and Kashmir willow cricket bats' },
    { name: 'Balls', slug: 'balls', description: 'Leather match balls, white ball, pink ball, and tape balls' },
    { name: 'Batting Pads', slug: 'batting-pads', description: 'Lightweight batting and wicketkeeping leg guards' },
    { name: 'Batting Gloves', slug: 'batting-gloves', description: 'Pro batting and wicketkeeping gloves' },
    { name: 'Helmets', slug: 'helmets', description: 'Titanium and steel grille protective cricket helmets' },
    { name: 'Clothing', slug: 'clothing', description: 'Breathable match jerseys, shirts and training wear' },
    { name: 'Shoes', slug: 'shoes', description: 'Metal spike and rubber turf cricket shoes' },
    { name: 'Bags', slug: 'bags', description: 'Wheelie and duffle cricket kit bags' },
    { name: 'Cricket Kits', slug: 'cricket-kits', description: 'Complete cricket kit sets for juniors and seniors' },
    { name: 'Stumps', slug: 'stumps', description: 'Wooden, plastic and spring-back stump sets' },
  ].map((cat) => {
    const [firstImage] = listCategoryImages(cat.slug);
    return { ...cat, imageUrl: firstImage ? firstImage.url : null };
  });

  const categories = {};
  for (const cat of categoriesData) {
    categories[cat.slug] = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, imageUrl: cat.imageUrl },
      create: cat,
    });
  }

  const brandsData = [
    {
      name: 'Kookaburra',
      slug: 'kookaburra',
      description: 'Australian heritage cricket equipment',
      logoUrl: 'https://images.unsplash.com/photo-1630459255066-6e6abe44af7d?w=200&h=200&fit=crop&auto=format',
    },
    {
      name: 'Gray-Nicolls',
      slug: 'gray-nicolls',
      description: 'Classic English willow bats and gear',
      logoUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=200&h=200&fit=crop&auto=format',
    },
    {
      name: 'SG',
      slug: 'sg',
      description: 'Sanspareils Greenlands match-grade cricket gear',
      logoUrl: 'https://images.unsplash.com/photo-1562515964-27fd7e9f4059?w=200&h=200&fit=crop&auto=format',
    },
    {
      name: 'SS',
      slug: 'ss',
      description: 'Sareen Sports Ton series bats and protection',
      logoUrl: 'https://images.unsplash.com/photo-1594470117722-de4b9a02ebed?w=200&h=200&fit=crop&auto=format',
    },
    {
      name: 'CA Sports',
      slug: 'ca-sports',
      description: 'Pakistani international cricket hardware',
      logoUrl: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=200&h=200&fit=crop&auto=format',
    },
    {
      name: 'Gunn & Moore',
      slug: 'gunn-moore',
      description: 'Precision CNC-crafted English bats',
      logoUrl: 'https://images.unsplash.com/photo-1590650516494-0c8e4a4dd67e?w=200&h=200&fit=crop&auto=format',
    },
    {
      name: 'Masuri',
      slug: 'masuri',
      description: 'Test-grade protective cricket helmets',
      logoUrl: 'https://images.unsplash.com/photo-1613143618698-af9f2b0e3f26?w=200&h=200&fit=crop&auto=format',
    },
    {
      name: 'Adidas',
      slug: 'adidas',
      description: 'High-performance cricket footwear and apparel',
      logoUrl: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=200&h=200&fit=crop&auto=format',
    },
  ];

  const brands = {};
  for (const brand of brandsData) {
    brands[brand.slug] = await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: { name: brand.name, description: brand.description, logoUrl: brand.logoUrl },
      create: brand,
    });
  }

  // ─── 24 products across all 8 categories ────────────────────────────────────
  const productsData = [
    // ── BATS ──────────────────────────────────────────────────────────────────
    {
      name: 'Kookaburra Kahuna Pro English Willow Bat',
      slug: 'kookaburra-kahuna-pro-english-willow-bat',
      description:
        'Grade 1 unbleached English willow bat engineered for all-round stroke makers with a balanced mid sweet spot. The 12-piece Sarawak cane handle absorbs vibration while the full profile gives you maximum power through cover and mid-on.',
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
      averageRating: 4.8,
      reviewCount: 24,
      soldCount: 68,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=600&h=450&fit=crop&auto=format',
          altText: 'Kookaburra Kahuna Pro front view',
          isPrimary: true,
          sortOrder: 0,
        },
        {
          url: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&h=450&fit=crop&auto=format',
          altText: 'Kookaburra Kahuna Pro profile',
          isPrimary: false,
          sortOrder: 1,
        },
      ],
    },
    {
      name: 'Gray-Nicolls Classic Scoop Bat',
      slug: 'gray-nicolls-classic-scoop-bat',
      description:
        'Iconic Gray-Nicolls power profile crafted from Grade 2 English willow with ultra-light pickup. The scooped back redistributes weight to the edges and spine, delivering exceptional boundary hitting from front-foot drives to pull shots.',
      price: 329.0,
      discount: 5,
      stock: 3,
      sizes: ['SH', 'LH'],
      specs: {
        willowType: 'Grade 2 English Willow',
        weight: '1150g',
        sweetSpot: 'Mid-Low',
        handle: 'Semi-Oval Cane',
        edges: '36mm',
      },
      categorySlug: 'bats',
      brandSlug: 'gray-nicolls',
      averageRating: 4.5,
      reviewCount: 18,
      soldCount: 42,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&h=450&fit=crop&auto=format',
          altText: 'Gray-Nicolls Classic Scoop front',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'CA Plus 15000 Players Edition Bat',
      slug: 'ca-plus-15000-players-edition-bat',
      description:
        'Hand-selected Sialkot-finished Grade 1 English willow bat built for explosive T20 boundary hitting. The low-mid sweet spot and high swell make it ideal for attacking batters who play predominantly in the V.',
      price: 389.0,
      discount: 0,
      stock: 9,
      sizes: ['SH', 'LH'],
      specs: {
        willowType: 'Grade 1 English Willow',
        weight: '1210g',
        sweetSpot: 'Low-Mid',
        handle: 'Round Sarawak Cane',
        edges: '40mm',
      },
      categorySlug: 'bats',
      brandSlug: 'ca-sports',
      averageRating: 4.7,
      reviewCount: 31,
      soldCount: 55,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?w=600&h=450&fit=crop&auto=format',
          altText: 'CA Plus 15000 bat',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SG Sunny Tonny Kashmir Willow Bat',
      slug: 'sg-sunny-tonny-kashmir-willow-bat',
      description:
        'Affordable SG Kashmir willow bat ideal for club players, net sessions, and turf wicket practice. The full-size SH blade delivers a satisfying feel without breaking the bank.',
      price: 89.0,
      discount: 0,
      stock: 25,
      sizes: ['SH', 'Youth', 'Junior'],
      specs: {
        willowType: 'Grade A Kashmir Willow',
        weight: '1200g',
        sweetSpot: 'Mid',
        handle: 'Cane + Rubber Composite',
      },
      categorySlug: 'bats',
      brandSlug: 'sg',
      averageRating: 4.1,
      reviewCount: 47,
      soldCount: 112,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1588345921523-c2dcdb7f1dcd?w=600&h=450&fit=crop&auto=format',
          altText: 'SG Sunny Tonny bat',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'Gray-Nicolls Legend Limited Edition Bat',
      slug: 'gray-nicolls-legend-limited-edition-bat',
      description:
        'Collector-grade Players Reserve English willow bat — currently sold out awaiting next seasonal drop. The unbleached premium willow, hand-oiled finish, and ultra-thin edges produce an extraordinary pick-up weight.',
      price: 599.0,
      discount: 0,
      stock: 0,
      sizes: ['SH'],
      specs: {
        willowType: 'Players Reserve Grade 1+',
        weight: '1175g',
        sweetSpot: 'Mid',
        edges: '34mm',
      },
      categorySlug: 'bats',
      brandSlug: 'gray-nicolls',
      averageRating: 4.9,
      reviewCount: 11,
      soldCount: 29,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=600&h=450&fit=crop&crop=right&auto=format',
          altText: 'Gray-Nicolls Legend bat',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── BALLS ─────────────────────────────────────────────────────────────────
    {
      name: 'Kookaburra Turf Red Match Ball (4-Piece)',
      slug: 'kookaburra-turf-red-match-ball',
      description:
        'Official 4-piece hand-stitched alum-tanned leather cricket ball suitable for 50-over and multi-day matches. The pronounced seam and hand-stitched quarters provide natural movement throughout the innings.',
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
      averageRating: 4.6,
      reviewCount: 58,
      soldCount: 145,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=600&h=450&fit=crop&auto=format',
          altText: 'Kookaburra red match ball',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SG Test White Leather Match Ball',
      slug: 'sg-test-white-leather-match-ball',
      description:
        'High-visibility white leather match ball designed for limited-overs day-night fixtures. Premium alum-tanned leather with a consistent seam ensures it retains its shape and shine well into the death overs.',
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
      averageRating: 4.4,
      reviewCount: 33,
      soldCount: 89,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=600&h=450&fit=crop&auto=format',
          altText: 'SG white match ball',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SS Pink Dukes Test Match Ball',
      slug: 'ss-pink-dukes-test-match-ball',
      description:
        'Day-night Test match pink ball produced to Dukes specification. The machine-stitched seam and high-quality hide are designed to retain shape and swing under floodlights.',
      price: 54.0,
      discount: 0,
      stock: 18,
      sizes: ['Senior 156g'],
      specs: {
        material: 'Premium Cowhide',
        weight: '156g',
        construction: '4-Piece',
        color: 'Pink',
      },
      categorySlug: 'balls',
      brandSlug: 'ss',
      averageRating: 4.3,
      reviewCount: 14,
      soldCount: 37,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1562519571-b3fc9e44f5ac?w=600&h=450&fit=crop&auto=format',
          altText: 'Pink test match ball',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── PADS ──────────────────────────────────────────────────────────────────
    {
      name: 'SS Test Opener Batting Pads',
      slug: 'ss-test-opener-batting-pads',
      description:
        'Ultra-lightweight high-density foam batting pads with cane rods and breathable mesh bolsters. The three-strap nylon harness ensures a secure fit whether facing pace or spin.',
      price: 94.0,
      discount: 15,
      stock: 16,
      sizes: ['Adult', 'Youth', 'Small Adult'],
      specs: {
        weight: '680g per pad',
        protection: 'High-Density Foam + Cane',
        facing: 'PU Wipe-Clean',
        straps: '3 Nylon',
      },
      categorySlug: 'batting-pads',
      brandSlug: 'ss',
      averageRating: 4.5,
      reviewCount: 20,
      soldCount: 46,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=600&h=450&fit=crop&auto=format',
          altText: 'SS Test Opener batting pads',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SG RSD Extreme Batting Pads',
      slug: 'sg-rsd-extreme-batting-pads',
      description:
        'Tour-spec pads featuring SG\'s patented multi-layered cane and foam composite. The anatomical knee roll and high-density shin block absorb full-pace deliveries while remaining feather-light.',
      price: 119.0,
      discount: 8,
      stock: 10,
      sizes: ['Adult', 'Youth'],
      specs: {
        weight: '640g per pad',
        protection: 'Multi-layer Cane + HD Foam',
        facing: 'Hand-Stitched PVC',
        straps: '3 Velcro',
      },
      categorySlug: 'batting-pads',
      brandSlug: 'sg',
      averageRating: 4.7,
      reviewCount: 16,
      soldCount: 38,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1590656872261-a9d4de27d34c?w=600&h=450&fit=crop&auto=format',
          altText: 'SG RSD Extreme pads',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── GLOVES ────────────────────────────────────────────────────────────────
    {
      name: 'Gunn & Moore Prima 808 Batting Gloves',
      slug: 'gm-prima-808-batting-gloves',
      description:
        'Pittards leather palm batting gloves featuring split-finger construction and HD foam impact bars. Mesh-back ventilation keeps hands cool during long innings while the rubberised grip improves bat control.',
      price: 78.0,
      discount: 0,
      stock: 4,
      sizes: ['Adult', 'Large', 'Youth'],
      specs: {
        palm: 'Pittards Calf Leather',
        backhand: 'PU with Two-Piece Thumb',
        weight: '390g pair',
        protection: 'HD Foam Impact Bars',
      },
      categorySlug: 'batting-gloves',
      brandSlug: 'gunn-moore',
      averageRating: 4.6,
      reviewCount: 27,
      soldCount: 61,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=600&h=450&fit=crop&auto=format',
          altText: 'GM Prima 808 gloves',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'Kookaburra Pro 4.0 Batting Gloves',
      slug: 'kookaburra-pro-4-batting-gloves',
      description:
        'Premium sheepskin leather palm gloves with Poron XRD impact-absorbing finger spines. The ergonomic two-piece thumb design minimises the risk of hyperextension without compromising bat feel.',
      price: 95.0,
      discount: 0,
      stock: 7,
      sizes: ['Adult', 'Youth'],
      specs: {
        palm: 'Sheepskin Leather',
        impact: 'Poron XRD Spines',
        thumb: 'Two-Piece Ergonomic',
        weight: '380g pair',
      },
      categorySlug: 'batting-gloves',
      brandSlug: 'kookaburra',
      averageRating: 4.8,
      reviewCount: 19,
      soldCount: 44,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1575377427642-087cf684f29d?w=600&h=450&fit=crop&auto=format',
          altText: 'Kookaburra Pro 4.0 gloves',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── HELMETS ───────────────────────────────────────────────────────────────
    {
      name: 'Masuri C-Line Titanium Helmet',
      slug: 'masuri-c-line-titanium-helmet',
      description:
        'BS7928:2013 compliant helmet with titanium grille and halo reinforcement for international-grade protection. The Dial-Fit adjustment system provides a precise, secure fit without tools.',
      price: 215.0,
      discount: 5,
      stock: 11,
      sizes: ['S', 'M', 'L', 'XL'],
      specs: {
        certification: 'BS7928:2013',
        grille: 'Titanium',
        weight: '790g',
        shell: 'ABS Impact Shell',
        fit: 'Dial-Fit Adjustment',
      },
      categorySlug: 'helmets',
      brandSlug: 'masuri',
      averageRating: 4.9,
      reviewCount: 35,
      soldCount: 52,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1575361204480-aadea25e6e68?w=600&h=450&fit=crop&auto=format',
          altText: 'Masuri C-Line titanium helmet',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SG Optipro Helmet',
      slug: 'sg-optipro-helmet',
      description:
        'SG\'s flagship test-match helmet featuring a stainless steel grille and dual-density ABS outer shell. The wide peak reduces glare on the sightscreen and the chin cup holds the helmet firmly during agile footwork.',
      price: 165.0,
      discount: 10,
      stock: 9,
      sizes: ['S', 'M', 'L', 'XL'],
      specs: {
        certification: 'BS7928:2013',
        grille: 'Stainless Steel',
        weight: '810g',
        shell: 'Dual-Density ABS',
      },
      categorySlug: 'helmets',
      brandSlug: 'sg',
      averageRating: 4.5,
      reviewCount: 22,
      soldCount: 41,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1590650046871-92965bcd8c95?w=600&h=450&fit=crop&auto=format',
          altText: 'SG Optipro helmet',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── JERSEYS ───────────────────────────────────────────────────────────────
    {
      name: 'Adidas Pro T20 Breathable Match Jersey',
      slug: 'adidas-pro-t20-match-jersey',
      description:
        'Moisture-wicking AEROREADY cricket jersey built for peak ventilation during intense innings. 100% recycled polyester mesh construction is lightweight, durable, and sustainable.',
      price: 54.0,
      discount: 0,
      stock: 32,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      specs: {
        fabric: '100% Recycled Polyester Mesh',
        technology: 'Adidas AEROREADY',
        fit: 'Athletic Cut',
        weight: '185g',
      },
      categorySlug: 'clothing',
      brandSlug: 'adidas',
      averageRating: 4.5,
      reviewCount: 42,
      soldCount: 98,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=600&h=450&fit=crop&auto=format',
          altText: 'Adidas T20 match jersey',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'CA Sports Pro Elite Training Jersey',
      slug: 'ca-sports-pro-elite-training-jersey',
      description:
        'Lightweight dri-fit training jersey with raglan sleeves for unrestricted arm movement. Available in PCB and club white — ideal for net sessions and fitness training in Pakistan\'s summer heat.',
      price: 34.0,
      discount: 0,
      stock: 48,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      specs: {
        fabric: 'Dri-Fit Polyester',
        fit: 'Regular',
        weight: '160g',
        sleeves: 'Raglan',
      },
      categorySlug: 'clothing',
      brandSlug: 'ca-sports',
      averageRating: 4.2,
      reviewCount: 29,
      soldCount: 76,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1562183241-840b8af0721e?w=600&h=450&fit=crop&auto=format',
          altText: 'CA Sports training jersey',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SG Test Whites Long-Sleeve Cricket Shirt',
      slug: 'sg-test-whites-long-sleeve-shirt',
      description:
        'Traditional Test-match long-sleeve cricket shirt in pure white with a buttoned placket and embroidered collar. Performance polyester-cotton blend keeps you cool through two full sessions in the field.',
      price: 48.0,
      discount: 5,
      stock: 20,
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      specs: {
        fabric: '55% Polyester 45% Cotton',
        fit: 'Regular',
        weight: '210g',
        collar: 'Buttoned Placket',
      },
      categorySlug: 'clothing',
      brandSlug: 'sg',
      averageRating: 4.3,
      reviewCount: 17,
      soldCount: 53,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1593642634524-b40b5baae6bb?w=600&h=450&fit=crop&auto=format',
          altText: 'SG Test Whites shirt',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── SHOES ─────────────────────────────────────────────────────────────────
    {
      name: 'Adidas Howzat Full-Spike Cricket Shoes',
      slug: 'adidas-howzat-full-spike-shoes',
      description:
        '11-stud full metal spike outsole with reinforced toe cap for fast bowlers and dynamic fielders. The EVA midsole cushions high-impact landings through long spells while the ankle collar provides lateral stability.',
      price: 129.0,
      discount: 12,
      stock: 2,
      sizes: ['UK 8', 'UK 9', 'UK 10', 'UK 11'],
      specs: {
        outsole: '11 Metal Spikes',
        midsole: 'EVA Cushioning',
        toeCap: 'Reinforced',
        weight: '385g per shoe',
      },
      categorySlug: 'shoes',
      brandSlug: 'adidas',
      averageRating: 4.7,
      reviewCount: 23,
      soldCount: 58,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&h=450&fit=crop&auto=format',
          altText: 'Adidas Howzat spike shoes',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'CA Sports Rubber Stud Turf Cricket Shoes',
      slug: 'ca-sports-rubber-stud-turf-shoes',
      description:
        'Rubber-studded turf cricket shoes designed for indoor, artificial wicket, and hard-ground play. Lightweight upper with mesh breathability and a padded ankle collar for all-day comfort.',
      price: 79.0,
      discount: 0,
      stock: 15,
      sizes: ['UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'],
      specs: {
        outsole: 'Rubber Multi-Stud',
        midsole: 'Phylon Foam',
        upper: 'Mesh + Synthetic',
        weight: '340g per shoe',
      },
      categorySlug: 'shoes',
      brandSlug: 'ca-sports',
      averageRating: 4.3,
      reviewCount: 31,
      soldCount: 72,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&h=450&fit=crop&auto=format',
          altText: 'CA Sports turf shoes',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SS TON Championship Spike Shoes',
      slug: 'ss-ton-championship-spike-shoes',
      description:
        'Leather upper championship spike shoes with a premium insole designed for multi-day match wear. The 7-spike configuration provides superior grip on natural turf without sacrificing agility.',
      price: 109.0,
      discount: 0,
      stock: 8,
      sizes: ['UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12'],
      specs: {
        outsole: '7 Metal Spikes',
        upper: 'Genuine Leather',
        insole: 'Premium Cushion',
        weight: '410g per shoe',
      },
      categorySlug: 'shoes',
      brandSlug: 'ss',
      averageRating: 4.5,
      reviewCount: 15,
      soldCount: 34,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&h=450&fit=crop&auto=format',
          altText: 'SS TON championship spike shoes',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── KIT BAGS ──────────────────────────────────────────────────────────────
    {
      name: 'Kookaburra Pro Wheelie 2.0 Kit Bag',
      slug: 'kookaburra-pro-wheelie-kit-bag',
      description:
        'Heavy-duty 120L cricket kit bag with twin padded bat sleeves, ventilated shoe tunnel, and tractor wheels. The external drink holder and bat-pocket zip make pitch-side organisation effortless.',
      price: 139.0,
      discount: 8,
      stock: 8,
      sizes: ['120L Standard'],
      specs: {
        capacity: '120 Litres',
        dimensions: '98 x 38 x 36 cm',
        material: '600D Braided Polyester',
        batSleeves: '2 Padded',
        wheels: 'Hard Tractor Wheels',
      },
      categorySlug: 'bags',
      brandSlug: 'kookaburra',
      averageRating: 4.6,
      reviewCount: 28,
      soldCount: 47,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&h=450&fit=crop&auto=format',
          altText: 'Kookaburra Wheelie Kit Bag',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'CA Sports Pro Duffle Kit Bag',
      slug: 'ca-sports-pro-duffle-kit-bag',
      description:
        'Spacious 90L duffle cricket kit bag with a large central compartment, side bat pocket, and padded shoulder straps. The waterproof base protects your gear on wet outfields.',
      price: 79.0,
      discount: 0,
      stock: 12,
      sizes: ['90L Standard'],
      specs: {
        capacity: '90 Litres',
        dimensions: '90 x 35 x 32 cm',
        material: '500D Polyester',
        batPocket: 'Side External',
        base: 'Waterproof PVC',
      },
      categorySlug: 'bags',
      brandSlug: 'ca-sports',
      averageRating: 4.4,
      reviewCount: 21,
      soldCount: 55,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&h=450&fit=crop&auto=format',
          altText: 'CA Sports Pro Duffle Bag',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },
    {
      name: 'SS Elite Premium Trolley Kit Bag',
      slug: 'ss-elite-premium-trolley-kit-bag',
      description:
        'Premium SS trolley bag with a retractable aluminium handle, in-line skate wheels, and six separate compartments including a dedicated helmet pod and padded bat tunnel.',
      price: 169.0,
      discount: 0,
      stock: 5,
      sizes: ['130L Premium'],
      specs: {
        capacity: '130 Litres',
        dimensions: '102 x 40 x 38 cm',
        material: '1200D Heavy-Duty Polyester',
        handle: 'Retractable Aluminium',
        wheels: 'In-line Skate Wheels',
      },
      categorySlug: 'bags',
      brandSlug: 'ss',
      averageRating: 4.8,
      reviewCount: 13,
      soldCount: 24,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1540553016722-983e48a2cd10?w=600&h=450&fit=crop&auto=format',
          altText: 'SS Elite trolley kit bag',
          isPrimary: true,
          sortOrder: 0,
        },
      ],
    },

    // ── CRICKET KITS ──────────────────────────────────────────────────────────
    {
      name: 'SG Complete Senior Cricket Kit',
      slug: 'sg-complete-senior-cricket-kit',
      description:
        'Ready-to-play senior kit including Kashmir willow bat, batting pads, gloves, helmet, thigh guard, abdominal guard and a wheelie kit bag. A practical starting set for club cricketers.',
      price: 249.0,
      discount: 10,
      stock: 6,
      sizes: ['Senior'],
      specs: { includes: 'Bat, Pads, Gloves, Helmet, Guards, Kit Bag', willowType: 'Kashmir Willow', bag: 'Wheelie' },
      categorySlug: 'cricket-kits',
      brandSlug: 'sg',
      averageRating: 4.4,
      reviewCount: 12,
      soldCount: 21,
    },
    {
      name: 'SS Junior Cricket Kit',
      slug: 'ss-junior-cricket-kit',
      description:
        'Junior-sized kit with bat, pads, gloves, helmet and carry bag, sized for players aged 10 to 13.',
      price: 179.0,
      discount: 0,
      stock: 10,
      sizes: ['Junior', 'Youth'],
      specs: { includes: 'Bat, Pads, Gloves, Helmet, Carry Bag', willowType: 'Kashmir Willow' },
      categorySlug: 'cricket-kits',
      brandSlug: 'ss',
      averageRating: 4.3,
      reviewCount: 9,
      soldCount: 18,
    },
    {
      name: 'CA Sports Club Cricket Kit',
      slug: 'ca-sports-club-cricket-kit',
      description:
        'Club-level kit with English willow bat, high-density batting pads, leather gloves, helmet and duffle bag.',
      price: 399.0,
      discount: 5,
      stock: 4,
      sizes: ['Senior'],
      specs: { includes: 'Bat, Pads, Gloves, Helmet, Duffle Bag', willowType: 'Grade 3 English Willow' },
      categorySlug: 'cricket-kits',
      brandSlug: 'ca-sports',
      averageRating: 4.6,
      reviewCount: 7,
      soldCount: 11,
    },

    // ── STUMPS ────────────────────────────────────────────────────────────────
    {
      name: 'Kookaburra Wooden Match Stumps Set',
      slug: 'kookaburra-wooden-match-stumps-set',
      description: 'Set of three seasoned ash stumps with two bails for turf and club matches.',
      price: 39.0,
      discount: 0,
      stock: 20,
      sizes: ['Senior'],
      specs: { material: 'Seasoned Ash', stumps: '3', bails: '2' },
      categorySlug: 'stumps',
      brandSlug: 'kookaburra',
      averageRating: 4.4,
      reviewCount: 10,
      soldCount: 30,
    },
    {
      name: 'SG Spring-Back Plastic Stumps Set',
      slug: 'sg-spring-back-plastic-stumps-set',
      description: 'Spring-back plastic stumps that reset after impact. Suited to nets and practice sessions.',
      price: 29.0,
      discount: 0,
      stock: 30,
      sizes: ['Senior', 'Junior'],
      specs: { material: 'Impact-Resistant Plastic', stumps: '3', feature: 'Spring Back' },
      categorySlug: 'stumps',
      brandSlug: 'sg',
      averageRating: 4.2,
      reviewCount: 14,
      soldCount: 44,
    },
    {
      name: 'SS Heavy-Duty Stumps With Stand',
      slug: 'ss-heavy-duty-stumps-with-stand',
      description: 'Full set of stumps and bails with a weighted stand for backyard and street cricket.',
      price: 34.0,
      discount: 10,
      stock: 15,
      sizes: ['Senior'],
      specs: { material: 'Hardwood + Rubber Base', stumps: '3', stand: 'Weighted' },
      categorySlug: 'stumps',
      brandSlug: 'ss',
      averageRating: 4.1,
      reviewCount: 8,
      soldCount: 26,
    },
  ];

  const localImages = buildImageMap(productsData);

  const productsBySlug = {};
  for (const item of productsData) {
    const { categorySlug, brandSlug, images: fallbackImages, averageRating, reviewCount, soldCount, ...productFields } = item;
    const images = localImages[item.slug] || fallbackImages || [];
    const product = await prisma.product.upsert({
      where: { slug: productFields.slug },
      update: {
        ...productFields,
        images: { deleteMany: {}, create: images },
        averageRating: averageRating ?? 0,
        reviewCount: reviewCount ?? 0,
        soldCount: soldCount ?? 0,
        categoryId: categories[categorySlug].id,
        brandId: brands[brandSlug].id,
      },
      create: {
        ...productFields,
        averageRating: averageRating ?? 0,
        reviewCount: reviewCount ?? 0,
        soldCount: soldCount ?? 0,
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

  // Remove legacy categories (pads, gloves, jerseys, kit-bags) left from earlier seeds once empty
  const currentSlugs = categoriesData.map((c) => c.slug);
  await prisma.category.deleteMany({
    where: { slug: { notIn: currentSlugs }, products: { none: {} } },
  });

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

    // Seed verified reviews
    await prisma.review.create({
      data: {
        userId: customer.id,
        productId: kahuna.id,
        rating: 5,
        title: 'Unmatched ping and balance',
        comment:
          'The Grade 1 English willow feels super crisp right out of the cover. Knocking-in was effortless and the mid sweet spot is perfect for my game.',
        isVerifiedPurchase: true,
      },
    });

    await prisma.review.create({
      data: {
        userId: customerTwo.id,
        productId: turfBall.id,
        rating: 4,
        title: 'Holds its shape excellently',
        comment:
          'The seam stays prominent even after 40 overs and the leather quality is exactly what you expect from Kookaburra.',
        isVerifiedPurchase: true,
      },
    });
  }

  console.log(`Seed completed: ${productsData.length} products seeded across ${categoriesData.length} categories and ${brandsData.length} brands.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
