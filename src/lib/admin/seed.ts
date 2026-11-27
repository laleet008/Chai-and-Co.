/**
 * Deterministic seed generator for the Chai & Co. back-office.
 *
 * Produces a complete, internally-consistent fictional merchant database:
 * catalogue, inventory with batch traceability, customers, ~600 orders with
 * events, suppliers, warehouses, discount campaigns, reviews, notifications
 * and an activity log. Everything derives from a single seed so runs are
 * reproducible and testable.
 */

import { PRODUCTS } from '@/lib/products';
import { buildSku } from './format';
import { COURIERS, WAREHOUSE_NAMES } from './constants';
import {
  chance,
  createRng,
  gaussian,
  hashSeed,
  intBetween,
  pick,
  pickMany,
  recentDate,
  shuffle,
  uid,
  weighted,
  type Rng
} from './random';
import { toISO, toISODateTime } from './date';
import type {
  ActivityEvent,
  AdminDataset,
  AdminNotification,
  CatalogueProduct,
  Customer,
  CustomerAddress,
  CustomerSegment,
  DeliveryOption,
  Discount,
  InventoryBatch,
  InventoryItem,
  ModerationReview,
  Order,
  OrderEvent,
  OrderLine,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  SalesChannel,
  StockMovement,
  StockMovementReason,
  Supplier,
  Warehouse
} from './types';
import { ADMIN_DATASET_VERSION } from './constants';

const SEED = hashSeed('chai-and-co-admin-v1');

/* ------------------------------------------------------------------ */
/* Name / place pools                                                  */
/* ------------------------------------------------------------------ */

const NEPALI_FIRST = [
  'Anita',
  'Suraj',
  'Priya',
  'Roshni',
  'Manisha',
  'Devendra',
  'Shanta',
  'Aarati',
  'Bikash',
  'Sunita',
  'Kiran',
  'Nabin',
  'Sarita',
  'Prakash',
  'Rekha',
  'Dipesh',
  'Muna',
  'Sagar',
  'Bimala',
  'Gopal',
  'Nirmala',
  'Rajesh',
  'Sabina',
  'Tek',
  'Pemba',
  'Lhakpa',
  'Dawa',
  'Sonam',
  'Bishnu',
  'Kamala',
  'Ganesh',
  'Urmila',
  'Hem',
  'Jharna',
  'Krishna',
  'Laxmi',
  'Mahesh',
  'Narayan',
  'Padma',
  'Ram'
];

const NEPALI_LAST = [
  'Shrestha',
  'Maharjan',
  'Gurung',
  'Tamang',
  'Rai',
  'Limbu',
  'Sherpa',
  'Thapa',
  'Karki',
  'Adhikari',
  'Bhattarai',
  'Poudel',
  'Sharma',
  'Khadka',
  'Basnet',
  'Magar',
  'Bhusal',
  'Neupane',
  'Subedi',
  'Dahal',
  'Chettri',
  'Bista',
  'Pradhan',
  'Malla',
  'Joshi',
  'Upreti',
  'Pant',
  'Gyawali',
  'Oli',
  'Regmi'
];

const INTL_FIRST = [
  'Oliver',
  'Clara',
  'Hugo',
  'Emma',
  'Lucas',
  'Sofia',
  'Noah',
  'Amelia',
  'Ethan',
  'Mia',
  'Liam',
  'Ava',
  'Felix',
  'Ingrid',
  'Mateo',
  'Yuki'
];

const INTL_LAST = [
  'Doyle',
  'Müller',
  'Baptiste',
  'Larsen',
  'Nakamura',
  'Rossi',
  'Okafor',
  'Silva',
  'Novak',
  'Andersen',
  'Petrov',
  'Dubois'
];

const INTL_CITIES: [string, string][] = [
  ['London', 'United Kingdom'],
  ['Vienna', 'Austria'],
  ['Lyon', 'France'],
  ['Brooklyn', 'United States'],
  ['Berlin', 'Germany'],
  ['Sydney', 'Australia'],
  ['Toronto', 'Canada'],
  ['Tokyo', 'Japan'],
  ['Singapore', 'Singapore'],
  ['Dubai', 'United Arab Emirates'],
  ['Amsterdam', 'Netherlands'],
  ['Zurich', 'Switzerland']
];

const NP_CITIES: [string, string][] = [
  ['Kathmandu', 'Kathmandu'],
  ['Lalitpur', 'Lalitpur'],
  ['Bhaktapur', 'Bhaktapur'],
  ['Pokhara', 'Kaski'],
  ['Biratnagar', 'Morang'],
  ['Birgunj', 'Parsa'],
  ['Dharan', 'Sunsari'],
  ['Butwal', 'Rupandehi'],
  ['Hetauda', 'Makwanpur'],
  ['Dhulikhel', 'Kavrepalanchok'],
  ['Ilam', 'Ilam'],
  ['Damak', 'Jhapa'],
  ['Itahari', 'Sunsari'],
  ['Bharatpur', 'Chitwan'],
  ['Nepalgunj', 'Banke'],
  ['Janakpur', 'Dhanusha']
];

const STOCKIST_NAMES = [
  'Himalayan Grocers',
  'The Tea Room Patan',
  'Summit Provisions',
  'Old Bazaar Collective',
  'Mountain Coffee & Tea',
  'Lakeside Pantry',
  'Kathmandu Organics',
  'Everest Fine Foods'
];

const TAG_POOL = [
  'gift',
  'subscription',
  'wholesale',
  'repeat',
  'referral',
  'instagram',
  'reedem-points',
  'festival',
  'corporate',
  'sample-pack',
  'vip',
  'careful-pack'
];

/* ------------------------------------------------------------------ */
/* Suppliers & warehouses                                              */
/* ------------------------------------------------------------------ */

function buildSuppliers(): Supplier[] {
  return [
    {
      id: 'sup-ilam-estate',
      name: 'Ilam Estate Cooperative',
      contactName: 'Bedan Karki',
      email: 'bedan@ilamestate.example',
      phone: '+977 27 540 118',
      location: 'Ilam, Province No. 1',
      leadTimeDays: 21,
      terms: 'Net 30',
      active: true
    },
    {
      id: 'sup-tinworks',
      name: 'Patan Tin Works',
      contactName: 'Suman Shakya',
      email: 'orders@patantin.example',
      phone: '+977 1 552 7740',
      location: 'Patan, Lalitpur',
      leadTimeDays: 14,
      terms: 'Net 15 · 50% deposit',
      active: true
    },
    {
      id: 'sup-labels',
      name: 'Machhapuchhre Labels',
      contactName: 'Nirmala Rai',
      email: 'hello@machhalabels.example',
      phone: '+977 1 438 9922',
      location: 'Balaju, Kathmandu',
      leadTimeDays: 10,
      terms: 'Net 15',
      active: true
    },
    {
      id: 'sup-courier',
      name: 'Nepal Courier Co.',
      contactName: 'Ramesh Bhandari',
      email: 'dispatch@nepalcourier.example',
      phone: '+977 1 411 2200',
      location: 'Teku, Kathmandu',
      leadTimeDays: 1,
      terms: 'Weekly billing',
      active: true
    },
    {
      id: 'sup-earto',
      name: 'Terhathum Smallholders',
      contactName: 'Pemba Sherpa',
      email: 'pemba@terhathumleaf.example',
      phone: '+977 26 460 033',
      location: 'Terhathum, Province No. 1',
      leadTimeDays: 28,
      terms: 'Net 45',
      active: false
    }
  ];
}

function buildWarehouses(): Warehouse[] {
  return [
    {
      id: 'wh-ktm',
      name: 'Kathmandu Depot',
      city: 'Kathmandu',
      district: 'Kathmandu',
      capacityGrams: 480_000,
      active: true
    },
    {
      id: 'wh-ilam',
      name: 'Ilam Estate Barn',
      city: 'Ilam',
      district: 'Ilam',
      capacityGrams: 260_000,
      active: true
    },
    {
      id: 'wh-brt',
      name: 'Biratnagar Hub',
      city: 'Biratnagar',
      district: 'Morang',
      capacityGrams: 140_000,
      active: true
    }
  ];
}

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

const SUPPLIER_FOR_TYPE: Record<string, string> = {
  black: 'sup-ilam-estate',
  green: 'sup-ilam-estate',
  white: 'sup-earto',
  oolong: 'sup-terhathum'
};

function buildCatalogue(now: Date, rng: Rng): CatalogueProduct[] {
  return PRODUCTS.map((p) => {
    const createdAt = recentDate(rng, now, 900, 1.1);
    const updatedAt = recentDate(rng, now, 60, 1);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      teaType: p.type,
      status: 'active' as const,
      tagline: p.tagline,
      accent: p.accent,
      basePrice: p.priceBase,
      costPrice: Math.round(p.priceBase * 0.42),
      harvestMonth: p.harvestMonth,
      elevationMeters: p.elevationMeters,
      createdAt: toISODateTime(createdAt),
      updatedAt: toISODateTime(updatedAt),
      description: p.longDescription,
      tastingNotes: p.tastingNotes,
      sizes: p.sizes.map((s) => s.grams),
      supplierId: SUPPLIER_FOR_TYPE[p.type] ?? 'sup-ilam-estate',
      featured: p.id === 'mist-first-flush' || p.id === 'silver-tips',
      seoTitle: `${p.name} · Single-estate Nepali ${p.type} tea`,
      seoDescription: p.oneLiner
    };
  });
}

/* ------------------------------------------------------------------ */
/* Inventory                                                           */
/* ------------------------------------------------------------------ */

function buildInventory(
  catalogue: CatalogueProduct[],
  now: Date,
  rng: Rng
): { inventory: InventoryItem[]; movements: StockMovement[] } {
  const inventory: InventoryItem[] = [];
  const movements: StockMovement[] = [];

  catalogue.forEach((product) => {
    const source = PRODUCTS.find((p) => p.id === product.id)!;
    product.sizes.forEach((grams, i) => {
      const size =
        source.sizes.find((s) => s.grams === grams) ?? source.sizes[1]!;
      const retail = Math.round(product.basePrice * size.multiplier);
      const cost = Math.round(product.costPrice * size.multiplier * 0.9);
      const reorderPoint = intBetween(rng, 12, 40);
      const onHand = weighted<number>(rng, [
        [intBetween(rng, 0, reorderPoint - 1), 2],
        [intBetween(rng, reorderPoint, reorderPoint * 4), 5],
        [intBetween(rng, reorderPoint * 4, reorderPoint * 9), 2]
      ]);
      const reserved = Math.min(
        onHand,
        intBetween(rng, 0, Math.max(0, Math.floor(onHand * 0.2)))
      );
      const batchCount = grams <= 50 ? 2 : 3;
      const batches: InventoryBatch[] = [];
      let remaining = onHand;
      for (let b = 0; b < batchCount; b++) {
        const isLast = b === batchCount - 1;
        const gramsInBatch = isLast
          ? remaining
          : Math.max(0, Math.floor(remaining * (0.3 + rng() * 0.3)));
        remaining -= gramsInBatch;
        if (gramsInBatch <= 0) continue;
        const harvested = recentDate(rng, now, 200, 1);
        batches.push({
          id: uid(rng, 'lot'),
          lot: `IL-${toISO(harvested).replace(/-/g, '')}-${String(i + 1).padStart(2, '0')}${b}`,
          harvestedOn: toISO(harvested),
          grams: gramsInBatch + intBetween(rng, 0, 20),
          remainingGrams: gramsInBatch,
          costPerGram: Math.round(cost / Math.max(1, grams))
        });
      }

      inventory.push({
        key: `${product.id}__${grams}`,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        teaType: product.teaType,
        accent: product.accent,
        sizeGrams: grams,
        sizeLabel: size.label,
        sku: buildSku(product.name, grams),
        onHand,
        reserved,
        reorderPoint,
        reorderQty: reorderPoint * 3,
        costPrice: cost,
        retailPrice: retail,
        warehouse: pick(rng, WAREHOUSE_NAMES),
        batches,
        updatedAt: toISODateTime(recentDate(rng, now, 45, 1))
      });
    });
  });

  // Historic stock movements per item, most recent first.
  inventory.forEach((item) => {
    let balance = item.onHand;
    const count = intBetween(rng, 6, 16);
    for (let i = 0; i < count; i++) {
      const reason = weighted<StockMovementReason>(rng, [
        ['sale', 5],
        ['restock', 3],
        ['return', 1],
        ['damage', 1],
        ['sampling', 1],
        ['adjustment', 1],
        ['transfer', 1]
      ]);
      const delta =
        reason === 'sale'
          ? -intBetween(rng, 1, 4)
          : reason === 'restock'
            ? intBetween(rng, 10, item.reorderQty)
            : reason === 'return'
              ? intBetween(rng, 1, 2)
              : -intBetween(rng, 1, 3);
      balance = Math.max(0, balance - delta);
      movements.push({
        id: uid(rng, 'mv'),
        at: toISODateTime(recentDate(rng, now, 120, 1)),
        productId: item.productId,
        sizeGrams: item.sizeGrams,
        reason,
        delta,
        balanceAfter: balance,
        actor: pick(rng, [
          'Bedan Karki',
          'System',
          'Suman Shakya',
          'Warehouse KTM'
        ]),
        reference:
          reason === 'sale' ? `CH${intBetween(rng, 100000, 999999)}` : undefined
      });
    }
  });

  movements.sort((a, b) => (a.at < b.at ? 1 : -1));
  return { inventory, movements };
}

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

function segmentFor(
  totalOrders: number,
  totalSpent: number,
  daysSinceLast: number,
  rng: Rng,
  isWholesale: boolean
): CustomerSegment {
  if (isWholesale) return 'wholesale';
  if (daysSinceLast > 365) return 'churned';
  if (daysSinceLast > 180) return 'at-risk';
  if (totalSpent > 60000 && totalOrders >= 4) return 'vip';
  if (totalOrders >= 5 && daysSinceLast <= 90) return 'loyal';
  if (totalOrders >= 2) return 'returning';
  if (chance(rng, 0.7)) return 'new';
  return 'returning';
}

function buildAddresses(
  rng: Rng,
  firstName: string,
  lastName: string,
  phone: string,
  city: string,
  district: string,
  country: string
): CustomerAddress[] {
  const labels = ['Home', 'Office', 'Parents'];
  const count = weighted<number>(rng, [
    [1, 6],
    [2, 3],
    [3, 1]
  ]);
  const out: CustomerAddress[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      id: uid(rng, 'addr'),
      label: labels[i] ?? `Address ${i + 1}`,
      firstName,
      lastName,
      phone,
      address: `${intBetween(rng, 1, 240)} ${pick(rng, ['Naya Bazar', 'Mangal Bazar', 'Jhamsikhel Rd', 'Lakeside Marg', 'Dhobighat Rd', 'Durbar Marg'])}`,
      city,
      district,
      country,
      isDefault: i === 0
    });
  }
  return out;
}

function buildCustomers(now: Date, rng: Rng): Customer[] {
  const customers: Customer[] = [];
  const COUNT = 96;

  for (let i = 0; i < COUNT; i++) {
    const isIntl = i % 7 === 3;
    const useIntlName = isIntl && chance(rng, 0.75);
    const firstName = useIntlName
      ? pick(rng, INTL_FIRST)
      : pick(rng, NEPALI_FIRST);
    const lastName = useIntlName
      ? pick(rng, INTL_LAST)
      : pick(rng, NEPALI_LAST);
    const [city, districtCountry] = isIntl
      ? pick(rng, INTL_CITIES)
      : pick(rng, NP_CITIES);
    const isNepal = !isIntl;
    const district = isNepal ? districtCountry : '';
    const country = isIntl ? districtCountry : 'Nepal';
    const phone = isIntl
      ? `+${intBetween(rng, 1, 99)} ${intBetween(rng, 1000, 9999)} ${intBetween(rng, 100000, 999999)}`
      : `+977 98${intBetween(rng, 10000000, 99999999)}`;
    const createdAt = recentDate(rng, now, 1000, 1.05);

    const totalOrders = weighted<number>(rng, [
      [intBetween(rng, 1, 1), 5],
      [intBetween(rng, 2, 4), 5],
      [intBetween(rng, 5, 9), 3],
      [intBetween(rng, 10, 26), 1]
    ]);
    const isWholesale = chance(rng, 0.08);
    const avgValue = Math.round(
      gaussian(rng, isWholesale ? 24000 : 4200, 1400)
    );
    const totalSpent = Math.max(500, avgValue * totalOrders);
    const lastOrderDays = weighted<number>(rng, [
      [intBetween(rng, 0, 14), 4],
      [intBetween(rng, 15, 60), 4],
      [intBetween(rng, 61, 180), 3],
      [intBetween(rng, 181, 420), 2]
    ]);
    const lastOrderAt = toISODateTime(recentDate(rng, now, lastOrderDays, 1));
    const segment = segmentFor(
      totalOrders,
      totalSpent,
      lastOrderDays,
      rng,
      isWholesale
    );

    const fullName = `${firstName} ${lastName}`;
    customers.push({
      id: `cus-${String(i + 1).padStart(4, '0')}`,
      firstName,
      lastName,
      fullName,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${isIntl ? 'mail.example' : 'mail.example.np'}`,
      phone,
      city,
      district: isNepal ? district : districtCountry,
      country,
      createdAt: toISODateTime(createdAt),
      segment,
      tags: pickMany(rng, TAG_POOL, intBetween(rng, 0, 3)),
      totalOrders,
      totalSpent,
      averageOrderValue: Math.round(totalSpent / totalOrders),
      lastOrderAt,
      lifetimeValue: Math.round(totalSpent * (segment === 'vip' ? 1.4 : 1.1)),
      marketingOptIn: chance(rng, 0.62),
      notes: chance(rng, 0.25)
        ? pick(rng, [
            'Prefers refill bags, no tin.',
            'Allergic to jasmine blends.',
            'Corporate gifting account — invoice required.',
            'Left a 5-star review on Silver Tips.',
            'Requested no plastic in packaging.'
          ])
        : '',
      addresses: buildAddresses(
        rng,
        firstName,
        lastName,
        phone,
        city,
        district || districtCountry,
        country
      ),
      preference: {
        favouriteTeaType: pick(rng, [
          'black',
          'green',
          'white',
          'oolong',
          'none'
        ] as const),
        brewStrength: pick(rng, ['light', 'medium', 'strong'] as const),
        milkPreference: pick(rng, ['no-milk', 'milk', 'sometimes'] as const),
        marketingEmails: chance(rng, 0.6),
        smsAlerts: chance(rng, 0.35),
        giftWrapping: chance(rng, 0.4)
      }
    });
  }

  return customers;
}

/* ------------------------------------------------------------------ */
/* Orders                                                              */
/* ------------------------------------------------------------------ */

const ORDER_STATUS_WEIGHTS: [OrderStatus, number][] = [
  ['delivered', 9],
  ['shipped', 3],
  ['packed', 2],
  ['confirmed', 2],
  ['pending', 2],
  ['cancelled', 1],
  ['refunded', 1]
];

function paymentForStatus(
  status: OrderStatus,
  method: PaymentMethod,
  rng: Rng
): PaymentStatus {
  if (status === 'refunded') return 'refunded';
  if (status === 'cancelled') return chance(rng, 0.5) ? 'refunded' : 'failed';
  if (method === 'cod') return status === 'delivered' ? 'paid' : 'pending';
  if (status === 'pending') return 'pending';
  return 'paid';
}

function buildOrderLines(
  rng: Rng,
  inventory: InventoryItem[],
  totalWeightSchedule: number
): OrderLine[] {
  const lineCount = weighted<number>(rng, [
    [1, 5],
    [2, 4],
    [3, 2],
    [4, 1]
  ]);
  const lines: OrderLine[] = [];
  const used = new Set<string>();
  for (let i = 0; i < lineCount; i++) {
    let item = pick(rng, inventory);
    let guard = 0;
    while (used.has(item.key) && guard++ < 8) item = pick(rng, inventory);
    used.add(item.key);
    const qty = weighted<number>(rng, [
      [1, 6],
      [2, 3],
      [3, 2],
      [intBetween(rng, 4, 8), totalWeightSchedule > 0.6 ? 1 : 0]
    ]);
    const batch = item.batches[0]?.lot;
    lines.push({
      id: uid(rng, 'ln'),
      productId: item.productId,
      slug: item.slug,
      name: item.name,
      accent: item.accent,
      teaType: item.teaType,
      sizeGrams: item.sizeGrams,
      sizeLabel: item.sizeLabel,
      unitPrice: item.retailPrice,
      qty: Math.max(1, qty),
      batch
    });
  }
  return lines;
}

function eventsForOrder(
  rng: Rng,
  status: OrderStatus,
  createdAt: Date,
  actor: string
): OrderEvent[] {
  const pipeline: { to: OrderStatus; label: string; actor: string }[] = [
    { to: 'confirmed', label: 'Payment confirmed', actor: 'System' },
    { to: 'packed', label: 'Picked and packed', actor: 'Warehouse KTM' },
    { to: 'shipped', label: 'Handed to courier', actor: 'Warehouse KTM' },
    { to: 'delivered', label: 'Delivered to customer', actor: 'Courier' }
  ];
  const events: OrderEvent[] = [
    {
      id: uid(rng, 'ev'),
      at: toISODateTime(createdAt),
      label: 'Order placed',
      actor,
      to: 'pending'
    }
  ];
  if (status === 'pending') return events;

  if (status === 'cancelled') {
    events.push({
      id: uid(rng, 'ev'),
      at: toISODateTime(
        new Date(createdAt.getTime() + intBetween(rng, 1, 30) * 3_600_000)
      ),
      label: 'Order cancelled by merchant',
      actor: 'Aashish (manager)',
      from: 'pending',
      to: 'cancelled'
    });
    return events;
  }

  if (status === 'refunded') {
    events.push(
      {
        id: uid(rng, 'ev'),
        at: toISODateTime(new Date(createdAt.getTime() + 2 * 3_600_000)),
        label: 'Payment confirmed',
        actor: 'System',
        from: 'pending',
        to: 'confirmed'
      },
      {
        id: uid(rng, 'ev'),
        at: toISODateTime(new Date(createdAt.getTime() + 14 * 3_600_000)),
        label: 'Picked and packed',
        actor: 'Warehouse KTM',
        from: 'confirmed',
        to: 'packed'
      },
      {
        id: uid(rng, 'ev'),
        at: toISODateTime(new Date(createdAt.getTime() + 30 * 3_600_000)),
        label: 'Handed to courier',
        actor: 'Warehouse KTM',
        from: 'packed',
        to: 'shipped'
      },
      {
        id: uid(rng, 'ev'),
        at: toISODateTime(new Date(createdAt.getTime() + 74 * 3_600_000)),
        label: 'Refunded — damaged in transit',
        actor: 'Aashish (manager)',
        from: 'shipped',
        to: 'refunded'
      }
    );
    return events;
  }

  const targetIdx = pipeline.findIndex((p) => p.to === status);
  let cursor = createdAt.getTime();
  for (let i = 0; i <= targetIdx; i++) {
    const step = pipeline[i]!;
    cursor += intBetween(rng, 1, 30) * 3_600_000;
    const prev = i === 0 ? 'pending' : pipeline[i - 1]!.to;
    events.push({
      id: uid(rng, 'ev'),
      at: toISODateTime(new Date(cursor)),
      label: step.label,
      actor: step.actor,
      from: prev,
      to: step.to
    });
  }
  return events;
}

function buildOrders(
  now: Date,
  rng: Rng,
  customers: Customer[],
  inventory: InventoryItem[]
): Order[] {
  const orders: Order[] = [];
  const COUNT = 620;

  for (let i = 0; i < COUNT; i++) {
    const createdAt = recentDate(rng, now, 400, 1.35);
    const status = weighted<OrderStatus>(rng, ORDER_STATUS_WEIGHTS);
    const channel = weighted<SalesChannel>(rng, [
      ['online', 12],
      ['stockist', 2],
      ['market', 1],
      ['wholesale', 1]
    ]);
    const method: PaymentMethod = weighted(rng, [
      ['card', 6],
      ['esewa', 3],
      ['khalti', 3],
      ['cod', 2]
    ]);
    const deliveryOption: DeliveryOption = weighted(rng, [
      ['standard', 8],
      ['express', 3],
      ['kathmandu', 2]
    ]);

    const isWholesale = channel === 'wholesale';
    const lines = buildOrderLines(rng, inventory, isWholesale ? 0.8 : 0.4);
    const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
    const promoCode = chance(rng, 0.22)
      ? pick(rng, ['CHAI10', 'MIST', 'FIRSTFLUSH', 'FESTIVAL15'])
      : undefined;
    const discount = promoCode
      ? promoCode === 'MIST'
        ? 0
        : Math.round(
            subtotal *
              (promoCode === 'CHAI10'
                ? 0.1
                : promoCode === 'FESTIVAL15'
                  ? 0.15
                  : 0.08)
          )
      : 0;
    const shipping =
      promoCode === 'MIST' || subtotal - discount >= 3000
        ? 0
        : deliveryOption === 'express'
          ? 250
          : deliveryOption === 'kathmandu'
            ? 400
            : 150;
    const tax = Math.round((subtotal - discount) * 0.0);
    const total = Math.max(0, subtotal - discount + shipping + tax);

    let customer = pick(rng, customers);
    if (channel === 'stockist') {
      customer = customers.find((c) => c.segment === 'wholesale') ?? customer;
    }

    const actor = `${customer!.fullName}`;
    const events = eventsForOrder(rng, status, createdAt, actor);
    const updatedAt = events[events.length - 1]!.at;
    const id = `CH${String(100000 + i * 7 + intBetween(rng, 0, 5)).slice(0, 6)}`;

    const courier =
      status === 'shipped' || status === 'delivered'
        ? pick(rng, COURIERS)
        : undefined;
    const tags =
      status === 'refunded'
        ? ['refund']
        : chance(rng, 0.18)
          ? pickMany(rng, TAG_POOL, 1)
          : [];
    if (channel === 'stockist') tags.push(pick(rng, STOCKIST_NAMES));
    if (channel === 'wholesale') tags.push('wholesale');

    orders.push({
      id,
      createdAt: toISODateTime(createdAt),
      updatedAt,
      customerId: customer!.id,
      customerName: customer!.fullName,
      email: customer!.email,
      phone: customer!.phone,
      status,
      paymentStatus: paymentForStatus(status, method, rng),
      paymentMethod: method,
      deliveryOption,
      channel,
      shippingAddress: {
        firstName: customer!.firstName,
        lastName: customer!.lastName,
        phone: customer!.phone,
        address: customer!.addresses[0]?.address ?? '1 Naya Bazar',
        city: customer!.city,
        district: customer!.district || 'Kathmandu',
        country: customer!.country
      },
      lines,
      subtotal,
      discount,
      shipping,
      tax,
      total,
      promoCode,
      note: chance(rng, 0.12)
        ? pick(rng, [
            'Please gift-wrap and include a handwritten note.',
            'Call before delivery — gate is locked.',
            'Deliver after 6pm.',
            'Leave with the neighbour if I am out.'
          ])
        : undefined,
      tags,
      events,
      trackingNumber:
        courier && status !== 'cancelled'
          ? `${pick(rng, ['NCC', 'ARX', 'PTH', 'DHL'])}${intBetween(rng, 100000000, 999999999)}`
          : undefined,
      courier
    });
  }

  orders.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return orders;
}

/* ------------------------------------------------------------------ */
/* Discounts                                                           */
/* ------------------------------------------------------------------ */

function buildDiscounts(now: Date, rng: Rng): Discount[] {
  const base: Omit<Discount, 'id' | 'usageCount' | 'createdAt'>[] = [
    {
      code: 'CHAI10',
      kind: 'percentage',
      value: 10,
      description: 'Welcome offer — 10% off the first order.',
      active: true,
      usageLimit: null,
      startsAt: toISO(new Date(now.getTime() - 300 * 86_400_000)),
      endsAt: toISO(new Date(now.getTime() + 300 * 86_400_000)),
      minSubtotal: 0,
      appliesTo: 'all'
    },
    {
      code: 'MIST',
      kind: 'free-shipping',
      value: 0,
      description: 'Free standard shipping, no minimum.',
      active: true,
      usageLimit: null,
      startsAt: toISO(new Date(now.getTime() - 200 * 86_400_000)),
      endsAt: toISO(new Date(now.getTime() + 120 * 86_400_000)),
      minSubtotal: 0,
      appliesTo: 'all'
    },
    {
      code: 'FIRSTFLUSH',
      kind: 'percentage',
      value: 8,
      description: 'First-flush pre-order discount.',
      active: true,
      usageLimit: 500,
      startsAt: toISO(new Date(now.getTime() - 60 * 86_400_000)),
      endsAt: toISO(new Date(now.getTime() + 30 * 86_400_000)),
      minSubtotal: 2000,
      appliesTo: 'tea-type',
      appliesToValue: 'white'
    },
    {
      code: 'FESTIVAL15',
      kind: 'percentage',
      value: 15,
      description: 'Dashain–Tihar festival campaign.',
      active: true,
      usageLimit: 1000,
      startsAt: toISO(new Date(now.getTime() - 10 * 86_400_000)),
      endsAt: toISO(new Date(now.getTime() + 25 * 86_400_000)),
      minSubtotal: 3500,
      appliesTo: 'all'
    },
    {
      code: 'TINBACK',
      kind: 'fixed',
      value: 300,
      description: 'Return your old tin, get NPR 300 off a refill.',
      active: false,
      usageLimit: 200,
      startsAt: toISO(new Date(now.getTime() - 180 * 86_400_000)),
      endsAt: toISO(new Date(now.getTime() - 30 * 86_400_000)),
      minSubtotal: 1500,
      appliesTo: 'all'
    },
    {
      code: 'STOCKIST20',
      kind: 'percentage',
      value: 20,
      description: 'Wholesale partner pricing.',
      active: true,
      usageLimit: null,
      startsAt: toISO(new Date(now.getTime() - 400 * 86_400_000)),
      endsAt: toISO(new Date(now.getTime() + 400 * 86_400_000)),
      minSubtotal: 10000,
      appliesTo: 'all'
    }
  ];

  return base.map((d, i) => ({
    ...d,
    id: `disc-${i + 1}`,
    usageCount: intBetween(rng, 12, 900),
    createdAt: toISODateTime(recentDate(rng, now, 420, 1))
  }));
}

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

const REVIEW_TITLES = [
  'Exactly what I hoped for.',
  'Beautiful tin, better tea.',
  'My new morning ritual.',
  'Worth every rupee.',
  'Delicate and layered.',
  'Arrived quickly, packaged well.',
  'A little pricey but excellent.',
  'Will order the refill next time.',
  'Full-bodied and honest.',
  'Not for me, but well made.'
];

const REVIEW_BODIES = [
  'The muscatel note is real. I brewed it at 90°C and it opened up beautifully after about three minutes.',
  'I have been drinking this every morning for two weeks and I am not tired of it yet. The tin looks lovely on the shelf.',
  'Delivery to Pokhara took three days. The leaf is fresh and fragrant — I can smell the hillside when I open the lid.',
  'Slightly astringent if you over-steep, so weigh your leaf. Once dialled in, it is a lovely cup.',
  'Bought this as a gift for my father who is fussy about tea. He asked me to order three more tins.',
  'I prefer to cold-brew this overnight. The sweetness comes out and there is no bitterness at all.',
  'Solid everyday tea. Nothing precious about it — just reliable and good with a splash of milk.',
  'The packaging is genuinely impressive for a Nepali brand. The double lid keeps it fresh for months.',
  'A touch expensive for the quantity, but the quality justifies it. I will buy again for special occasions.',
  'Not quite to my taste — I prefer something smokier — but it is clearly a high-quality leaf.'
];

function buildReviews(
  now: Date,
  rng: Rng,
  catalogue: CatalogueProduct[],
  customers: Customer[]
): ModerationReview[] {
  const reviews: ModerationReview[] = [];
  const COUNT = 58;
  for (let i = 0; i < COUNT; i++) {
    const product = pick(rng, catalogue);
    const customer = pick(rng, customers);
    const stars = weighted<1 | 2 | 3 | 4 | 5>(rng, [
      [5, 9],
      [4, 5],
      [3, 2],
      [2, 1],
      [1, 1]
    ]);
    const createdAt = recentDate(rng, now, 300, 1.2);
    const status = weighted<ModerationReview['status']>(rng, [
      ['published', 7],
      ['pending', 3],
      ['rejected', 1]
    ]);
    const flagged = stars <= 2 && chance(rng, 0.4);
    reviews.push({
      id: uid(rng, 'rev'),
      productId: product.id,
      productName: product.name,
      author: customer.fullName,
      location:
        customer.country === 'Nepal'
          ? `${customer.city}, ${customer.district}`
          : `${customer.city}, ${customer.country}`,
      stars,
      title: pick(rng, REVIEW_TITLES),
      body: pick(rng, REVIEW_BODIES),
      createdAt: toISODateTime(createdAt),
      status,
      helpfulCount: intBetween(rng, 0, 42),
      flagged,
      reply:
        status === 'published' && chance(rng, 0.28)
          ? 'Thank you so much for the kind words — it means a lot to the small team who plucked and packed this. — The Chai & Co. team'
          : undefined
    });
  }
  reviews.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return reviews;
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

function buildNotifications(
  now: Date,
  rng: Rng,
  orders: Order[],
  inventory: InventoryItem[],
  reviews: ModerationReview[]
): AdminNotification[] {
  const out: AdminNotification[] = [];

  orders.slice(0, 6).forEach((o) => {
    out.push({
      id: uid(rng, 'ntf'),
      kind: 'order',
      severity: 'info',
      title: `New order ${o.id}`,
      body: `${o.customerName} ordered ${o.lines.length} ${o.lines.length === 1 ? 'line' : 'lines'} · NPR ${o.total.toLocaleString('en-NP')}.`,
      at: o.createdAt,
      read: chance(rng, 0.5),
      href: `/admin/orders/${o.id}`,
      actor: o.customerName
    });
  });

  inventory
    .filter((i) => i.onHand <= i.reorderPoint)
    .slice(0, 5)
    .forEach((i) => {
      out.push({
        id: uid(rng, 'ntf'),
        kind: 'low-stock',
        severity: i.onHand === 0 ? 'critical' : 'warning',
        title: `${i.name} · ${i.sizeLabel} low`,
        body: `${i.onHand} units left against a reorder point of ${i.reorderPoint}.`,
        at: toISODateTime(recentDate(rng, now, 8, 1)),
        read: false,
        href: '/admin/inventory'
      });
    });

  reviews
    .filter((r) => r.status === 'pending')
    .slice(0, 4)
    .forEach((r) => {
      out.push({
        id: uid(rng, 'ntf'),
        kind: 'review',
        severity: 'info',
        title: `Review awaiting moderation`,
        body: `${r.author} left ${r.stars}★ on ${r.productName}.`,
        at: r.createdAt,
        read: chance(rng, 0.4),
        href: '/admin/reviews'
      });
    });

  out.push(
    {
      id: uid(rng, 'ntf'),
      kind: 'system',
      severity: 'info',
      title: 'Nightly backup completed',
      body: 'The merchant dataset was backed up to the Ilam estate barn mirror.',
      at: toISODateTime(recentDate(rng, now, 2, 1)),
      read: true
    },
    {
      id: uid(rng, 'ntf'),
      kind: 'payment',
      severity: 'success',
      title: 'eSewa payouts reconciled',
      body: 'Yesterday’s eSewa settlements reconciled with zero variance.',
      at: toISODateTime(recentDate(rng, now, 3, 1)),
      read: true
    }
  );

  out.sort((a, b) => (a.at < b.at ? 1 : -1));
  return out;
}

/* ------------------------------------------------------------------ */
/* Activity log                                                        */
/* ------------------------------------------------------------------ */

const ACTIVITY_TEMPLATES: {
  kind: ActivityEvent['kind'];
  action: string;
  make: (
    rng: Rng,
    ctx: {
      orders: Order[];
      products: CatalogueProduct[];
      customers: Customer[];
    }
  ) => {
    summary: string;
    targetType: string;
    targetId?: string;
    href?: string;
  };
}[] = [
  {
    kind: 'order',
    action: 'status-changed',
    make: (rng, ctx) => {
      const o = pick(rng, ctx.orders);
      const to = pick(rng, [
        'confirmed',
        'packed',
        'shipped',
        'delivered'
      ] as OrderStatus[]);
      return {
        summary: `Order ${o.id} moved to ${to}.`,
        targetType: 'order',
        targetId: o.id,
        href: `/admin/orders/${o.id}`
      };
    }
  },
  {
    kind: 'inventory',
    action: 'restocked',
    make: (rng, ctx) => {
      const p = pick(rng, ctx.products);
      return {
        summary: `Restocked ${p.name} — ${intBetween(rng, 20, 120)} units received.`,
        targetType: 'inventory',
        targetId: p.id,
        href: '/admin/inventory'
      };
    }
  },
  {
    kind: 'product',
    action: 'updated',
    make: (rng, ctx) => {
      const p = pick(rng, ctx.products);
      return {
        summary: `Updated pricing for ${p.name}.`,
        targetType: 'product',
        targetId: p.id,
        href: `/admin/products/${p.id}`
      };
    }
  },
  {
    kind: 'customer',
    action: 'created',
    make: (rng, ctx) => {
      const c = pick(rng, ctx.customers);
      return {
        summary: `New customer account: ${c.fullName}.`,
        targetType: 'customer',
        targetId: c.id,
        href: `/admin/customers/${c.id}`
      };
    }
  },
  {
    kind: 'discount',
    action: 'created',
    make: () => ({
      summary: 'Created campaign code FESTIVAL15.',
      targetType: 'discount',
      targetId: 'disc-4',
      href: '/admin/discounts'
    })
  },
  {
    kind: 'review',
    action: 'moderated',
    make: () => ({
      summary: 'Published a 5★ review on Mist First Flush.',
      targetType: 'review',
      href: '/admin/reviews'
    })
  },
  {
    kind: 'auth',
    action: 'signed-in',
    make: () => ({
      summary: 'Merchant admin signed in from Kathmandu.',
      targetType: 'session',
      href: '/admin/activity'
    })
  },
  {
    kind: 'settings',
    action: 'updated',
    make: () => ({
      summary: 'Updated free-shipping threshold to NPR 3,000.',
      targetType: 'settings',
      href: '/admin/settings'
    })
  }
];

const ACTORS: { name: string; role: ActivityEvent['actorRole'] }[] = [
  { name: 'Aashish Thapa', role: 'owner' },
  { name: 'Muna Gurung', role: 'manager' },
  { name: 'Bedan Karki', role: 'fulfilment' },
  { name: 'Priya Shrestha', role: 'analyst' },
  { name: 'System', role: 'owner' }
];

function buildActivity(
  now: Date,
  rng: Rng,
  orders: Order[],
  products: CatalogueProduct[],
  customers: Customer[]
): ActivityEvent[] {
  const out: ActivityEvent[] = [];
  const COUNT = 140;
  for (let i = 0; i < COUNT; i++) {
    const tpl = pick(rng, ACTIVITY_TEMPLATES);
    const actor = pick(rng, ACTORS);
    const detail = tpl.make(rng, { orders, products, customers });
    out.push({
      id: uid(rng, 'act'),
      kind: tpl.kind,
      action: tpl.action,
      summary: detail.summary,
      actor: actor.name,
      actorRole: actor.role,
      at: toISODateTime(recentDate(rng, now, 45, 1.4)),
      targetType: detail.targetType,
      targetId: detail.targetId,
      href: detail.href
    });
  }
  out.sort((a, b) => (a.at < b.at ? 1 : -1));
  return out;
}

/* ------------------------------------------------------------------ */
/* Public entry point                                                  */
/* ------------------------------------------------------------------ */

export function generateDataset(
  seed = SEED,
  now: Date = new Date()
): AdminDataset {
  const rng = createRng(seed);

  const suppliers = buildSuppliers();
  const warehouses = buildWarehouses();
  const products = buildCatalogue(now, rng);
  const { inventory, movements } = buildInventory(products, now, rng);
  const customers = buildCustomers(now, rng);
  const orders = buildOrders(now, rng, customers, inventory);
  const discounts = buildDiscounts(now, rng);
  const reviews = buildReviews(now, rng, products, customers);
  const notifications = buildNotifications(
    now,
    rng,
    orders,
    inventory,
    reviews
  );
  const activity = buildActivity(now, rng, orders, products, customers);

  return {
    version: ADMIN_DATASET_VERSION,
    generatedAt: toISODateTime(now),
    products,
    inventory,
    movements,
    orders,
    customers,
    suppliers,
    warehouses,
    discounts,
    reviews,
    notifications,
    activity
  };
}

/** Recompute a customer's derived aggregates after their orders change. */
export function recomputeCustomer(
  customer: Customer,
  orders: Order[]
): Customer {
  const mine = orders.filter(
    (o) => o.customerId === customer.id && o.status !== 'cancelled'
  );
  const totalSpent = mine.reduce((s, o) => s + o.total, 0);
  const totalOrders = mine.length;
  const lastOrderAt =
    mine.map((o) => o.createdAt).sort((a, b) => (a < b ? 1 : -1))[0] ?? null;
  return {
    ...customer,
    totalOrders,
    totalSpent,
    averageOrderValue: totalOrders ? Math.round(totalSpent / totalOrders) : 0,
    lastOrderAt,
    lifetimeValue: Math.round(
      totalSpent * (customer.segment === 'vip' ? 1.4 : 1.1)
    )
  };
}

export { shuffle };
