/**
 * prisma/seed.ts — Comprehensive demo data seed for Sweet Layers Bakery
 *
 * Run with:  npm run db:seed
 * Reset and reseed:  npm run db:reset
 *
 * Creates realistic demo data including:
 *  - 3 users (admin + 2 staff)
 *  - Business settings
 *  - 4 delivery zones
 *  - 3 suppliers
 *  - 4 customers with addresses
 *  - 17 ingredients with stock transactions
 *  - 4 recipes with ingredients
 *  - 4 products with 10 variants
 *  - 6 orders across all statuses (with items, status history, deliveries, invoices, payments)
 *  - 4 expenses
 */

import {
  PrismaClient,
  Role,
  DeliveryPricingMode,
  MeasurementUnit,
  IngredientTxType,
  OrderStatus,
  DeliveryType,
  DeliveryStatus,
  InvoiceStatus,
  PaymentMethod,
  PricingMode,
  ExpenseCategory,
} from "@prisma/client"
import bcrypt from "bcryptjs"

const prisma = new PrismaClient()
const BCRYPT_ROUNDS = 12

// ── Date helpers ──────────────────────────────────────────────────

function ago(days: number, hours = 0): Date {
  return new Date(Date.now() - (days * 24 + hours) * 60 * 60 * 1000)
}

function fromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
}

// ─────────────────────────────────────────────────────────────────
// 1. USERS
// ─────────────────────────────────────────────────────────────────

async function seedUsers(): Promise<Record<string, string>> {
  console.log("  → Seeding users…")

  const USERS = [
    { name: "Admin User", email: "admin@sweetlayers.com", password: "Admin123!", role: Role.ADMIN },
    { name: "Jane Baker", email: "jane@sweetlayers.com", password: "Staff123!", role: Role.STAFF },
    { name: "Tom Frost", email: "tom@sweetlayers.com", password: "Staff123!", role: Role.STAFF },
  ]

  const ids: Record<string, string> = {}

  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, BCRYPT_ROUNDS)
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { name: u.name, email: u.email, passwordHash, role: u.role, isActive: true },
    })
    ids[u.email] = user.id
  }

  return ids
}

// ─────────────────────────────────────────────────────────────────
// 2. BUSINESS SETTINGS
// ─────────────────────────────────────────────────────────────────

async function seedBusinessSettings() {
  console.log("  → Seeding business settings…")

  await prisma.businessSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      businessName: "Sweet Layers Bakery",
      addressLine1: "12 Baker Street",
      city: "Mumbai",
      postcode: "400001",
      country: "IN",
      phone: "+91 22 0000 0000",
      email: "hello@sweetlayers.com",
      website: "https://sweetlayers.com",
      currency: "INR",
      locale: "en-IN",
      defaultTaxRate: 0,
      taxLabel: "GST",
      invoicePrefix: "INV",
      invoiceNextNumber: 4, // 3 invoices seeded, next is 4
      orderPrefix: "ORD",
      orderNextNumber: 7, // 6 orders seeded, next is 7
      hourlyLaborRate: 15.0,
      monthlyOverheadCost: 800.0,
      estimatedMonthlyUnits: 40,
      defaultDeliveryMode: DeliveryPricingMode.ZONE,
      defaultFlatDeliveryFee: 5.0,
      distanceBaseFee: 3.0,
      distanceRatePerKm: 1.5,
    },
  })
}

// ─────────────────────────────────────────────────────────────────
// 3. DELIVERY ZONES
// ─────────────────────────────────────────────────────────────────

async function seedDeliveryZones(): Promise<Record<string, string>> {
  console.log("  → Seeding delivery zones…")

  await prisma.deliveryZone.createMany({
    skipDuplicates: true,
    data: [
      { name: "Local (0–5 miles)", flatFee: 5.0, sortOrder: 0 },
      { name: "Zone A (5–10 miles)", flatFee: 8.0, sortOrder: 1 },
      { name: "Zone B (10–20 miles)", flatFee: 12.0, sortOrder: 2 },
      { name: "Zone C (20+ miles)", flatFee: 18.0, sortOrder: 3 },
    ],
  })

  const zones = await prisma.deliveryZone.findMany()
  return Object.fromEntries(zones.map((z) => [z.name, z.id]))
}

// ─────────────────────────────────────────────────────────────────
// 4. SUPPLIERS
// ─────────────────────────────────────────────────────────────────

async function seedSuppliers(): Promise<Record<string, string>> {
  console.log("  → Seeding suppliers…")

  const existing = await prisma.supplier.findFirst({ where: { name: "Makro Wholesale" } })
  if (existing) {
    const all = await prisma.supplier.findMany()
    return Object.fromEntries(all.map((s) => [s.name, s.id]))
  }

  const makro = await prisma.supplier.create({
    data: {
      name: "Makro Wholesale",
      contactName: "Peter Grant",
      email: "trade@makro.co.uk",
      phone: "+44 800 123 4567",
      website: "https://makro.co.uk",
      notes: "Main dry goods and pantry supplier. Free delivery over £100.",
    },
  })

  const allied = await prisma.supplier.create({
    data: {
      name: "Allied Farms",
      contactName: "Fiona Daly",
      email: "wholesale@alliedfarms.co.uk",
      phone: "+44 161 234 5678",
      notes: "Local farm supplier — dairy and eggs. Delivers Tuesdays and Fridays.",
    },
  })

  const vanillaCo = await prisma.supplier.create({
    data: {
      name: "Vanilla & Co",
      contactName: "James Webb",
      email: "trade@vanillaandco.com",
      website: "https://vanillaandco.com",
      notes: "Premium extracts, colourings, and specialty baking ingredients.",
    },
  })

  return { "Makro Wholesale": makro.id, "Allied Farms": allied.id, "Vanilla & Co": vanillaCo.id }
}

// ─────────────────────────────────────────────────────────────────
// 5. CUSTOMERS
// ─────────────────────────────────────────────────────────────────

type CustomerResult = {
  ids: Record<string, string>
  addressIds: Record<string, string>
}

async function seedCustomers(): Promise<CustomerResult> {
  console.log("  → Seeding customers…")

  const guard = await prisma.customer.findFirst({ where: { email: "sarah.thompson@example.com" } })
  if (guard) {
    const all = await prisma.customer.findMany({
      where: {
        email: {
          in: [
            "sarah.thompson@example.com",
            "emma.clarke@example.com",
            "david.wilson@example.com",
            "lily.patel@example.com",
          ],
        },
      },
      include: { addresses: true },
    })
    const ids = Object.fromEntries(all.map((c) => [c.email!, c.id]))
    const addressIds = Object.fromEntries(
      all.flatMap((c) => c.addresses.map((a) => [`${c.email}-${a.label}`, a.id]))
    )
    return { ids, addressIds }
  }

  const sarah = await prisma.customer.create({
    data: {
      name: "Sarah Thompson",
      email: "sarah.thompson@example.com",
      phone: "+44 7700 900123",
      tags: ["regular", "birthday"],
      totalOrders: 2,
      lifetimeValue: 169,
      addresses: {
        create: [
          {
            label: "Home",
            line1: "45 Rose Lane",
            city: "Manchester",
            postcode: "M14 7PQ",
            country: "IN",
            isDefault: true,
          },
        ],
      },
    },
    include: { addresses: true },
  })

  const emma = await prisma.customer.create({
    data: {
      name: "Emma Clarke",
      email: "emma.clarke@example.com",
      phone: "+44 7700 900456",
      tags: ["regular"],
      totalOrders: 2,
      lifetimeValue: 111,
      addresses: {
        create: [
          {
            label: "Home",
            line1: "8 Maple Avenue",
            city: "Salford",
            postcode: "M6 5TH",
            country: "IN",
            isDefault: true,
          },
        ],
      },
    },
    include: { addresses: true },
  })

  const david = await prisma.customer.create({
    data: {
      name: "David Wilson",
      email: "david.wilson@example.com",
      phone: "+44 7700 900789",
      notes: "Corporate client — accounts team handles invoices. 30-day payment terms.",
      tags: ["corporate", "high-value"],
      totalOrders: 1,
      lifetimeValue: 430,
      addresses: {
        create: [
          {
            label: "Office",
            line1: "24 Commerce Street",
            line2: "Floor 3",
            city: "Manchester",
            postcode: "M2 4WU",
            country: "IN",
            isDefault: true,
          },
        ],
      },
    },
    include: { addresses: true },
  })

  const lily = await prisma.customer.create({
    data: {
      name: "Lily Patel",
      email: "lily.patel@example.com",
      phone: "+44 7700 900321",
      tags: ["new"],
      totalOrders: 1,
      lifetimeValue: 0,
      addresses: {
        create: [
          {
            label: "Home",
            line1: "3 Garden Close",
            city: "Manchester",
            postcode: "M20 2KL",
            country: "IN",
            isDefault: true,
          },
        ],
      },
    },
    include: { addresses: true },
  })

  const ids = {
    "sarah.thompson@example.com": sarah.id,
    "emma.clarke@example.com": emma.id,
    "david.wilson@example.com": david.id,
    "lily.patel@example.com": lily.id,
  }

  const addressIds = {
    "sarah.thompson@example.com-Home": sarah.addresses[0].id,
    "emma.clarke@example.com-Home": emma.addresses[0].id,
    "david.wilson@example.com-Office": david.addresses[0].id,
    "lily.patel@example.com-Home": lily.addresses[0].id,
  }

  return { ids, addressIds }
}

// ─────────────────────────────────────────────────────────────────
// 6. INGREDIENTS
// ─────────────────────────────────────────────────────────────────

async function seedIngredients(
  suppliers: Record<string, string>,
  adminId: string
): Promise<Record<string, string>> {
  console.log("  → Seeding ingredients…")

  const guard = await prisma.ingredient.findFirst({ where: { name: "Plain flour" } })
  if (guard) {
    const all = await prisma.ingredient.findMany()
    return Object.fromEntries(all.map((i) => [i.name, i.id]))
  }

  type IngredientSpec = {
    name: string
    description?: string
    category: string
    unit: MeasurementUnit
    costPerUnit: number
    currentStock: number
    lowStockThreshold: number
    supplierId?: string
    sku?: string
    extraTxs?: Array<{
      type: IngredientTxType
      qty: number
      sbefore: number
      safter: number
      note?: string
      daysAgo: number
    }>
  }

  const specs: IngredientSpec[] = [
    // ── Dry goods ─────────────────────────────────────────────
    {
      name: "Plain flour",
      sku: "DG-PF-001",
      category: "Dry goods",
      unit: MeasurementUnit.KG,
      costPerUnit: 0.85,
      currentStock: 10,
      lowStockThreshold: 2,
      supplierId: suppliers["Makro Wholesale"],
      extraTxs: [
        {
          type: "RESTOCK",
          qty: 5,
          sbefore: 5,
          safter: 10,
          note: "Weekly restock — Makro delivery",
          daysAgo: 14,
        },
      ],
    },
    {
      name: "Self-raising flour",
      sku: "DG-SRF-001",
      category: "Dry goods",
      unit: MeasurementUnit.KG,
      costPerUnit: 0.9,
      currentStock: 5,
      lowStockThreshold: 1,
      supplierId: suppliers["Makro Wholesale"],
    },
    {
      name: "Caster sugar",
      sku: "DG-CS-001",
      category: "Dry goods",
      unit: MeasurementUnit.KG,
      costPerUnit: 1.2,
      currentStock: 8,
      lowStockThreshold: 2,
      supplierId: suppliers["Makro Wholesale"],
    },
    {
      name: "Icing sugar",
      sku: "DG-IS-001",
      category: "Dry goods",
      unit: MeasurementUnit.KG,
      costPerUnit: 0.95,
      currentStock: 5,
      lowStockThreshold: 1,
      supplierId: suppliers["Makro Wholesale"],
    },
    {
      name: "Cocoa powder",
      sku: "DG-CO-001",
      category: "Dry goods",
      description: "Premium Dutch-process cocoa powder",
      unit: MeasurementUnit.KG,
      costPerUnit: 6.0,
      currentStock: 1.5,
      lowStockThreshold: 0.5,
      supplierId: suppliers["Makro Wholesale"],
    },
    {
      name: "Baking powder",
      sku: "DG-BP-001",
      category: "Dry goods",
      unit: MeasurementUnit.KG,
      costPerUnit: 4.5,
      currentStock: 0.8,
      lowStockThreshold: 0.2,
      supplierId: suppliers["Makro Wholesale"],
    },
    // ── Dairy & Eggs ──────────────────────────────────────────
    {
      name: "Unsalted butter",
      sku: "DA-UB-001",
      category: "Dairy & Eggs",
      unit: MeasurementUnit.KG,
      costPerUnit: 3.5,
      currentStock: 4,
      lowStockThreshold: 1,
      supplierId: suppliers["Allied Farms"],
      extraTxs: [
        {
          type: "RESTOCK",
          qty: 2,
          sbefore: 2,
          safter: 4,
          note: "Tuesday delivery — Allied Farms",
          daysAgo: 5,
        },
      ],
    },
    {
      name: "Whole milk",
      sku: "DA-WM-001",
      category: "Dairy & Eggs",
      unit: MeasurementUnit.L,
      costPerUnit: 1.1,
      currentStock: 6,
      lowStockThreshold: 1,
      supplierId: suppliers["Allied Farms"],
    },
    {
      name: "Double cream",
      sku: "DA-DC-001",
      category: "Dairy & Eggs",
      unit: MeasurementUnit.L,
      costPerUnit: 2.8,
      currentStock: 3,
      lowStockThreshold: 0.5,
      supplierId: suppliers["Allied Farms"],
    },
    {
      name: "Cream cheese",
      sku: "DA-CC-001",
      category: "Dairy & Eggs",
      description: "Full-fat cream cheese for frosting and fillings",
      unit: MeasurementUnit.KG,
      costPerUnit: 4.2,
      currentStock: 3,
      lowStockThreshold: 0.5,
      supplierId: suppliers["Allied Farms"],
    },
    {
      name: "Eggs (free range)",
      sku: "DA-EG-001",
      category: "Dairy & Eggs",
      description: "Free range medium eggs — 6 per box",
      unit: MeasurementUnit.PIECE,
      costPerUnit: 0.28,
      currentStock: 48,
      lowStockThreshold: 12,
      supplierId: suppliers["Allied Farms"],
      extraTxs: [
        {
          type: "RESTOCK",
          qty: 24,
          sbefore: 24,
          safter: 48,
          note: "Friday delivery — Allied Farms",
          daysAgo: 3,
        },
      ],
    },
    // ── Flavouring ────────────────────────────────────────────
    {
      name: "Vanilla extract",
      sku: "FL-VE-001",
      category: "Flavouring",
      description: "Pure vanilla extract — Nielsen-Massey",
      unit: MeasurementUnit.ML,
      costPerUnit: 0.018,
      currentStock: 500,
      lowStockThreshold: 100,
      supplierId: suppliers["Vanilla & Co"],
    },
    {
      name: "Red food colouring",
      sku: "FL-RFC-001",
      category: "Flavouring",
      description: "Professional-grade gel food colouring",
      unit: MeasurementUnit.ML,
      costPerUnit: 0.012,
      currentStock: 300,
      lowStockThreshold: 50,
      supplierId: suppliers["Vanilla & Co"],
    },
    // ── Chocolate ─────────────────────────────────────────────
    {
      name: "Dark chocolate (70%)",
      sku: "CH-DC-001",
      category: "Chocolate",
      description: "70% couverture chocolate callets — Valrhona",
      unit: MeasurementUnit.KG,
      costPerUnit: 8.5,
      currentStock: 2,
      lowStockThreshold: 0.5,
      supplierId: suppliers["Makro Wholesale"],
    },
    // ── Fresh fruit — LOW STOCK ───────────────────────────────
    {
      name: "Strawberries",
      sku: "FF-ST-001",
      category: "Fresh fruit",
      description: "Fresh British strawberries (seasonal)",
      unit: MeasurementUnit.KG,
      costPerUnit: 3.5,
      currentStock: 0.8,
      lowStockThreshold: 0.5,
      supplierId: suppliers["Allied Farms"],
      // Started with 1.2kg, 0.4kg wasted (perished) → 0.8kg remaining
      extraTxs: [
        {
          type: "WASTAGE",
          qty: 0.4,
          sbefore: 1.2,
          safter: 0.8,
          note: "Perished — past use-by date",
          daysAgo: 1,
        },
      ],
    },
    {
      name: "Lemons",
      sku: "FF-LM-001",
      category: "Fresh fruit",
      unit: MeasurementUnit.PIECE,
      costPerUnit: 0.3,
      currentStock: 20,
      lowStockThreshold: 5,
      supplierId: suppliers["Allied Farms"],
    },
    // ── Packaging — LOW STOCK ─────────────────────────────────
    {
      name: 'Cake boxes (8" square)',
      sku: "PK-CB8-001",
      category: "Packaging",
      description: 'White folding cake boxes — 8" × 8" × 4"',
      unit: MeasurementUnit.PIECE,
      costPerUnit: 1.2,
      currentStock: 4,
      lowStockThreshold: 5,
      supplierId: suppliers["Makro Wholesale"],
    },
  ]

  const ids: Record<string, string> = {}

  for (const spec of specs) {
    // Opening stock transaction (stockBefore = 0, stockAfter = initialStock)
    const initialStock = spec.extraTxs?.find((t) => t.type === "WASTAGE")
      ? spec.currentStock + (spec.extraTxs.find((t) => t.type === "WASTAGE")?.qty ?? 0)
      : spec.currentStock + (spec.extraTxs?.find((t) => t.type === "RESTOCK")?.qty ?? 0) ===
          spec.currentStock
        ? spec.currentStock
        : spec.currentStock -
          (spec.extraTxs?.reduce(
            (sum, t) => (t.type === "RESTOCK" ? sum + t.qty : sum - t.qty),
            0
          ) ?? 0)

    // Compute opening stock = currentStock minus all restocks, plus all wastage
    let openingStock = spec.currentStock
    for (const tx of spec.extraTxs ?? []) {
      if (tx.type === "RESTOCK") openingStock -= tx.qty
      if (tx.type === "WASTAGE") openingStock += tx.qty
    }

    const ingredient = await prisma.ingredient.create({
      data: {
        name: spec.name,
        description: spec.description,
        category: spec.category,
        unit: spec.unit,
        costPerUnit: spec.costPerUnit,
        currentStock: spec.currentStock,
        lowStockThreshold: spec.lowStockThreshold,
        supplierId: spec.supplierId,
        sku: spec.sku,
        transactions: {
          create: [
            {
              type: "OPENING_STOCK",
              quantity: openingStock,
              costPerUnit: spec.costPerUnit,
              stockBefore: 0,
              stockAfter: openingStock,
              performedById: adminId,
              note: "Initial stock",
              createdAt: ago(90),
            },
            ...(spec.extraTxs ?? []).map((tx) => ({
              type: tx.type,
              quantity: tx.qty,
              costPerUnit: spec.costPerUnit,
              stockBefore: tx.sbefore,
              stockAfter: tx.safter,
              performedById: adminId,
              note: tx.note,
              createdAt: ago(tx.daysAgo),
            })),
          ],
        },
      },
    })

    ids[spec.name] = ingredient.id
  }

  return ids
}

// ─────────────────────────────────────────────────────────────────
// 7. RECIPES
// ─────────────────────────────────────────────────────────────────

async function seedRecipes(ing: Record<string, string>): Promise<Record<string, string>> {
  console.log("  → Seeding recipes…")

  const guard = await prisma.recipe.findFirst({ where: { name: 'Victoria Sponge (8")' } })
  if (guard) {
    const all = await prisma.recipe.findMany()
    return Object.fromEntries(all.map((r) => [r.name, r.id]))
  }

  const victoria = await prisma.recipe.create({
    data: {
      name: 'Victoria Sponge (8")',
      description:
        "Classic two-layer Victoria sponge with whipped cream and jam filling. Light, fluffy and perfect for any celebration.",
      category: "Sponge cakes",
      yieldQuantity: 1,
      yieldUnit: '8" cake (serves 10-12)',
      estimatedLaborMinutes: 90,
      notes: "Bake at 180°C (fan 160°C) for 25-30 minutes. Cool completely before filling.",
      ingredients: {
        create: [
          { ingredientId: ing["Plain flour"], quantity: 0.225, unit: MeasurementUnit.KG },
          { ingredientId: ing["Unsalted butter"], quantity: 0.225, unit: MeasurementUnit.KG },
          { ingredientId: ing["Caster sugar"], quantity: 0.225, unit: MeasurementUnit.KG },
          { ingredientId: ing["Eggs (free range)"], quantity: 4, unit: MeasurementUnit.PIECE },
          { ingredientId: ing["Baking powder"], quantity: 0.01, unit: MeasurementUnit.KG },
          { ingredientId: ing["Vanilla extract"], quantity: 5, unit: MeasurementUnit.ML },
          { ingredientId: ing["Double cream"], quantity: 0.3, unit: MeasurementUnit.L },
          { ingredientId: ing["Icing sugar"], quantity: 0.05, unit: MeasurementUnit.KG },
        ],
      },
    },
  })

  const chocolate = await prisma.recipe.create({
    data: {
      name: 'Chocolate Fudge Cake (8")',
      description:
        "Rich, indulgent chocolate cake with chocolate ganache frosting. Deep flavour from premium cocoa and dark chocolate.",
      category: "Chocolate cakes",
      yieldQuantity: 1,
      yieldUnit: '8" cake (serves 10-12)',
      estimatedLaborMinutes: 120,
      notes:
        "Use room-temperature ingredients. Ganache should be made first and left to cool to spreading consistency.",
      ingredients: {
        create: [
          { ingredientId: ing["Plain flour"], quantity: 0.175, unit: MeasurementUnit.KG },
          { ingredientId: ing["Unsalted butter"], quantity: 0.175, unit: MeasurementUnit.KG },
          { ingredientId: ing["Caster sugar"], quantity: 0.3, unit: MeasurementUnit.KG },
          { ingredientId: ing["Eggs (free range)"], quantity: 3, unit: MeasurementUnit.PIECE },
          { ingredientId: ing["Cocoa powder"], quantity: 0.05, unit: MeasurementUnit.KG },
          { ingredientId: ing["Baking powder"], quantity: 0.008, unit: MeasurementUnit.KG },
          { ingredientId: ing["Whole milk"], quantity: 0.15, unit: MeasurementUnit.L },
          { ingredientId: ing["Dark chocolate (70%)"], quantity: 0.2, unit: MeasurementUnit.KG },
          { ingredientId: ing["Double cream"], quantity: 0.2, unit: MeasurementUnit.L },
        ],
      },
    },
  })

  const lemon = await prisma.recipe.create({
    data: {
      name: "Lemon Drizzle Loaf",
      description:
        "Zesty lemon loaf cake with a sharp lemon drizzle glaze. Moist, tangy and wonderfully fragrant.",
      category: "Loaf cakes",
      yieldQuantity: 1,
      yieldUnit: "2lb loaf (serves 8-10)",
      estimatedLaborMinutes: 75,
      notes:
        "Pierce the warm cake all over with a skewer before pouring on the drizzle so it soaks in thoroughly.",
      ingredients: {
        create: [
          { ingredientId: ing["Plain flour"], quantity: 0.2, unit: MeasurementUnit.KG },
          { ingredientId: ing["Unsalted butter"], quantity: 0.175, unit: MeasurementUnit.KG },
          {
            ingredientId: ing["Caster sugar"],
            quantity: 0.3,
            unit: MeasurementUnit.KG,
            notes: "175g for cake + 125g for drizzle",
          },
          { ingredientId: ing["Eggs (free range)"], quantity: 3, unit: MeasurementUnit.PIECE },
          { ingredientId: ing["Whole milk"], quantity: 0.1, unit: MeasurementUnit.L },
          { ingredientId: ing["Lemons"], quantity: 2, unit: MeasurementUnit.PIECE },
          { ingredientId: ing["Baking powder"], quantity: 0.005, unit: MeasurementUnit.KG },
        ],
      },
    },
  })

  const redVelvet = await prisma.recipe.create({
    data: {
      name: 'Red Velvet Cake (8")',
      description:
        "Striking red velvet cake with smooth cream cheese frosting. Velvety crumb with a hint of cocoa.",
      category: "Specialty cakes",
      yieldQuantity: 1,
      yieldUnit: '8" cake (serves 10-12)',
      estimatedLaborMinutes: 150,
      notes:
        "Use gel food colouring for the deepest colour. Cream cheese frosting must be chilled before piping.",
      ingredients: {
        create: [
          { ingredientId: ing["Plain flour"], quantity: 0.25, unit: MeasurementUnit.KG },
          { ingredientId: ing["Unsalted butter"], quantity: 0.125, unit: MeasurementUnit.KG },
          { ingredientId: ing["Caster sugar"], quantity: 0.35, unit: MeasurementUnit.KG },
          { ingredientId: ing["Eggs (free range)"], quantity: 2, unit: MeasurementUnit.PIECE },
          { ingredientId: ing["Cocoa powder"], quantity: 0.015, unit: MeasurementUnit.KG },
          { ingredientId: ing["Whole milk"], quantity: 0.24, unit: MeasurementUnit.L },
          { ingredientId: ing["Red food colouring"], quantity: 30, unit: MeasurementUnit.ML },
          { ingredientId: ing["Cream cheese"], quantity: 0.4, unit: MeasurementUnit.KG },
          { ingredientId: ing["Icing sugar"], quantity: 0.2, unit: MeasurementUnit.KG },
          { ingredientId: ing["Vanilla extract"], quantity: 5, unit: MeasurementUnit.ML },
        ],
      },
    },
  })

  return {
    'Victoria Sponge (8")': victoria.id,
    'Chocolate Fudge Cake (8")': chocolate.id,
    "Lemon Drizzle Loaf": lemon.id,
    'Red Velvet Cake (8")': redVelvet.id,
  }
}

// ─────────────────────────────────────────────────────────────────
// 8. PRODUCTS & VARIANTS
// ─────────────────────────────────────────────────────────────────

type VariantIds = Record<string, string>

async function seedProducts(recipes: Record<string, string>): Promise<VariantIds> {
  console.log("  → Seeding products…")

  const guard = await prisma.product.findFirst({ where: { name: "Victoria Sponge" } })
  if (guard) {
    const all = await prisma.productVariant.findMany()
    return Object.fromEntries(all.map((v) => [v.label, v.id]))
  }

  const variantIds: VariantIds = {}

  const createProduct = async (
    name: string,
    category: string,
    description: string,
    tags: string[],
    recipeKey: string,
    variants: Array<{ label: string; description: string; multiplier: number; price: number }>
  ) => {
    const product = await prisma.product.create({
      data: {
        name,
        description,
        category,
        tags,
        isActive: true,
        variants: {
          create: variants.map((v, i) => ({
            label: v.label,
            description: v.description,
            recipeId: recipes[recipeKey],
            recipeMultiplier: v.multiplier,
            pricingMode: PricingMode.MANUAL,
            manualPrice: v.price,
            isActive: true,
            sortOrder: i,
          })),
        },
      },
      include: { variants: true },
    })

    for (const variant of product.variants) {
      variantIds[variant.label] = variant.id
    }
  }

  await createProduct(
    "Victoria Sponge",
    "Sponge cakes",
    "Our signature light and fluffy Victoria sponge with whipped cream and strawberry jam. A timeless classic for any occasion.",
    ["classic", "popular", "celebration"],
    'Victoria Sponge (8")',
    [
      {
        label: '6" (serves 6–8)',
        description: "Ideal for intimate gatherings",
        multiplier: 0.75,
        price: 45.0,
      },
      {
        label: '8" (serves 10–12)',
        description: "Our most popular size",
        multiplier: 1.0,
        price: 65.0,
      },
      {
        label: '10" (serves 14–16)',
        description: "Perfect for large celebrations",
        multiplier: 1.5,
        price: 95.0,
      },
    ]
  )

  await createProduct(
    "Chocolate Fudge Cake",
    "Chocolate cakes",
    "Decadent layers of moist chocolate sponge sandwiched with rich chocolate ganache. Made with 70% Valrhona chocolate.",
    ["chocolate", "indulgent", "popular"],
    'Chocolate Fudge Cake (8")',
    [
      {
        label: '6" Choc Fudge (serves 6–8)',
        description: "Rich and indulgent — ideal for chocoholics",
        multiplier: 0.75,
        price: 55.0,
      },
      {
        label: '8" Choc Fudge (serves 10–12)',
        description: "Our bestselling chocolate cake",
        multiplier: 1.0,
        price: 79.0,
      },
    ]
  )

  await createProduct(
    "Lemon Drizzle Loaf",
    "Loaf cakes",
    "Zesty lemon loaf with a sharp drizzle glaze. Beautifully fragrant and perfectly moist — great for corporate gifting.",
    ["lemon", "zesty", "gifting"],
    "Lemon Drizzle Loaf",
    [
      {
        label: "Lemon Drizzle Standard",
        description: "Standard 2lb loaf (serves 8–10)",
        multiplier: 1.0,
        price: 38.0,
      },
      {
        label: "Lemon Drizzle Large",
        description: "Large 3lb loaf (serves 12–15)",
        multiplier: 1.5,
        price: 55.0,
      },
    ]
  )

  await createProduct(
    "Red Velvet Cake",
    "Specialty cakes",
    "Stunning red velvet cake with silky cream cheese frosting. Dramatic presentation with a subtle cocoa flavour.",
    ["premium", "specialty", "wedding"],
    'Red Velvet Cake (8")',
    [
      {
        label: '6" Red Velvet (serves 6–8)',
        description: "Striking centrepiece for smaller parties",
        multiplier: 0.75,
        price: 60.0,
      },
      {
        label: '8" Red Velvet (serves 10–12)',
        description: "Our signature red velvet — showstopping",
        multiplier: 1.0,
        price: 88.0,
      },
    ]
  )

  return variantIds
}

// ─────────────────────────────────────────────────────────────────
// 9. ORDERS (with status history, deliveries, invoices, payments)
// ─────────────────────────────────────────────────────────────────

const BUSINESS_SNAPSHOT = {
  businessName: "Sweet Layers Bakery",
  addressLine1: "12 Baker Street",
  city: "Manchester",
  postcode: "M1 1AA",
  country: "GB",
  phone: "+44 161 000 0000",
  email: "hello@sweetlayers.com",
  taxLabel: "VAT",
  taxRate: 0,
}

async function seedOrders(
  customerIds: Record<string, string>,
  addressIds: Record<string, string>,
  variantIds: VariantIds,
  zones: Record<string, string>,
  userIds: Record<string, string>
) {
  console.log("  → Seeding orders, deliveries, invoices, payments…")

  const guard = await prisma.order.findFirst({ where: { orderNumber: "ORD-0001" } })
  if (guard) return

  const adminId = userIds["admin@sweetlayers.com"]
  const janeId = userIds["jane@sweetlayers.com"]
  const tomId = userIds["tom@sweetlayers.com"]

  const sarahId = customerIds["sarah.thompson@example.com"]
  const emmaId = customerIds["emma.clarke@example.com"]
  const davidId = customerIds["david.wilson@example.com"]
  const lilyId = customerIds["lily.patel@example.com"]

  const sarahAddr = addressIds["sarah.thompson@example.com-Home"]
  const emmaAddr = addressIds["emma.clarke@example.com-Home"]
  const davidAddr = addressIds["david.wilson@example.com-Office"]
  const lilyAddr = addressIds["lily.patel@example.com-Home"]

  // ── ORDER 1: DELIVERED — Emma, Victoria Sponge 8" + Lemon Drizzle ──

  const order1 = await prisma.order.create({
    data: {
      orderNumber: "ORD-0001",
      customerId: emmaId,
      staffId: janeId,
      createdById: adminId,
      status: OrderStatus.DELIVERED,
      eventDate: ago(83),
      dueDate: ago(84),
      subtotal: 103.0,
      deliveryFee: 8.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 111.0,
      depositAmount: 55.5,
      depositPaid: true,
      customerNotes: "Please add a 'Happy Birthday Emma' message topper.",
      createdAt: ago(90),
      updatedAt: ago(83),
      statusHistory: {
        create: [
          {
            fromStatus: null,
            toStatus: OrderStatus.INQUIRY,
            changedById: adminId,
            note: "Order created",
            createdAt: ago(90),
          },
          {
            fromStatus: OrderStatus.INQUIRY,
            toStatus: OrderStatus.CONFIRMED,
            changedById: janeId,
            note: "Deposit received",
            createdAt: ago(89),
          },
          {
            fromStatus: OrderStatus.CONFIRMED,
            toStatus: OrderStatus.IN_PROGRESS,
            changedById: janeId,
            note: "Started baking",
            createdAt: ago(86),
          },
          {
            fromStatus: OrderStatus.IN_PROGRESS,
            toStatus: OrderStatus.READY,
            changedById: janeId,
            note: "QC passed — boxed and labelled",
            createdAt: ago(84, 4),
          },
          {
            fromStatus: OrderStatus.READY,
            toStatus: OrderStatus.OUT_FOR_DELIVERY,
            changedById: tomId,
            note: "Tom out for delivery",
            createdAt: ago(83, 2),
          },
          {
            fromStatus: OrderStatus.OUT_FOR_DELIVERY,
            toStatus: OrderStatus.DELIVERED,
            changedById: tomId,
            note: "Delivered to customer — left with neighbour",
            createdAt: ago(83),
          },
        ],
      },
      items: {
        create: [
          {
            productVariantId: variantIds['8" (serves 10–12)'],
            productNameSnapshot: "Victoria Sponge",
            variantLabelSnapshot: '8" (serves 10–12)',
            recipeNameSnapshot: 'Victoria Sponge (8")',
            recipeMultiplierUsed: 1.0,
            quantity: 1,
            unitPriceSnapshot: 65.0,
            ingredientCostSnapshot: 3.5,
            laborCostSnapshot: 22.5,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 46.0,
          },
          {
            productVariantId: variantIds["Lemon Drizzle Standard"],
            productNameSnapshot: "Lemon Drizzle Loaf",
            variantLabelSnapshot: "Lemon Drizzle Standard",
            recipeNameSnapshot: "Lemon Drizzle Loaf",
            recipeMultiplierUsed: 1.0,
            quantity: 1,
            unitPriceSnapshot: 38.0,
            ingredientCostSnapshot: 2.8,
            laborCostSnapshot: 18.75,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 41.55,
          },
        ],
      },
    },
  })

  await prisma.delivery.create({
    data: {
      orderId: order1.id,
      type: DeliveryType.DELIVERY,
      status: DeliveryStatus.DELIVERED,
      addressId: emmaAddr,
      addressSnapshot: {
        line1: "8 Maple Avenue",
        city: "Salford",
        postcode: "M6 5TH",
        country: "IN",
      },
      pricingMode: DeliveryPricingMode.ZONE,
      zoneId: zones["Zone A (5–10 miles)"],
      deliveryFee: 8.0,
      scheduledAt: ago(83, 2),
      deliveredAt: ago(83),
      driverStaffId: tomId,
      driverNotes: "Delivered safely — left with neighbour at No.6",
      createdAt: ago(90),
      updatedAt: ago(83),
    },
  })

  const inv1 = await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-0001",
      orderId: order1.id,
      customerId: emmaId,
      createdById: adminId,
      issuedAt: ago(84),
      dueDate: ago(77),
      subtotal: 103.0,
      deliveryFee: 8.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 111.0,
      amountPaid: 111.0,
      balanceDue: 0,
      status: InvoiceStatus.PAID,
      businessSnapshot: BUSINESS_SNAPSHOT,
      items: {
        create: [
          {
            description: 'Victoria Sponge — 8" (serves 10–12)',
            quantity: 1,
            unitPrice: 65.0,
            lineTotal: 65.0,
            sortOrder: 0,
          },
          {
            description: "Lemon Drizzle Loaf — Standard",
            quantity: 1,
            unitPrice: 38.0,
            lineTotal: 38.0,
            sortOrder: 1,
          },
          {
            description: "Delivery — Zone A (5–10 miles)",
            quantity: 1,
            unitPrice: 8.0,
            lineTotal: 8.0,
            sortOrder: 2,
          },
        ],
      },
    },
  })

  await prisma.payment.create({
    data: {
      invoiceId: inv1.id,
      amount: 55.5,
      method: PaymentMethod.BANK_TRANSFER,
      reference: "Deposit — EMMACLK-01",
      paidAt: ago(89),
      recordedById: adminId,
      notes: "50% deposit",
    },
  })

  await prisma.payment.create({
    data: {
      invoiceId: inv1.id,
      amount: 55.5,
      method: PaymentMethod.BANK_TRANSFER,
      reference: "Balance — EMMACLK-01",
      paidAt: ago(83, 6),
      recordedById: janeId,
      notes: "Balance paid on collection",
    },
  })

  // ── ORDER 2: DELIVERED — Sarah, Chocolate Fudge 8" + Victoria 6" × 2 ──

  const order2 = await prisma.order.create({
    data: {
      orderNumber: "ORD-0002",
      customerId: sarahId,
      staffId: janeId,
      createdById: janeId,
      status: OrderStatus.DELIVERED,
      eventDate: ago(53),
      dueDate: ago(54),
      subtotal: 169.0,
      deliveryFee: 0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 169.0,
      depositAmount: 0,
      depositPaid: false,
      customerNotes: "Collection — will pick up at 10am.",
      createdAt: ago(60),
      updatedAt: ago(53),
      statusHistory: {
        create: [
          {
            fromStatus: null,
            toStatus: OrderStatus.INQUIRY,
            changedById: janeId,
            note: "Order created",
            createdAt: ago(60),
          },
          {
            fromStatus: OrderStatus.INQUIRY,
            toStatus: OrderStatus.CONFIRMED,
            changedById: janeId,
            note: "Confirmed — no deposit",
            createdAt: ago(59),
          },
          {
            fromStatus: OrderStatus.CONFIRMED,
            toStatus: OrderStatus.IN_PROGRESS,
            changedById: janeId,
            note: "Baking started",
            createdAt: ago(55),
          },
          {
            fromStatus: OrderStatus.IN_PROGRESS,
            toStatus: OrderStatus.READY,
            changedById: janeId,
            note: "Ready for collection",
            createdAt: ago(53, 3),
          },
          {
            fromStatus: OrderStatus.READY,
            toStatus: OrderStatus.DELIVERED,
            changedById: adminId,
            note: "Collected by customer",
            createdAt: ago(53),
          },
        ],
      },
      items: {
        create: [
          {
            productVariantId: variantIds['8" Choc Fudge (serves 10–12)'],
            productNameSnapshot: "Chocolate Fudge Cake",
            variantLabelSnapshot: '8" Choc Fudge (serves 10–12)',
            recipeNameSnapshot: 'Chocolate Fudge Cake (8")',
            recipeMultiplierUsed: 1.0,
            quantity: 1,
            unitPriceSnapshot: 79.0,
            ingredientCostSnapshot: 4.8,
            laborCostSnapshot: 30.0,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 54.8,
          },
          {
            productVariantId: variantIds['6" (serves 6–8)'],
            productNameSnapshot: "Victoria Sponge",
            variantLabelSnapshot: '6" (serves 6–8)',
            recipeNameSnapshot: 'Victoria Sponge (8")',
            recipeMultiplierUsed: 0.75,
            quantity: 2,
            unitPriceSnapshot: 45.0,
            ingredientCostSnapshot: 2.6,
            laborCostSnapshot: 17.0,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 39.6,
          },
        ],
      },
    },
  })

  await prisma.delivery.create({
    data: {
      orderId: order2.id,
      type: DeliveryType.PICKUP,
      status: DeliveryStatus.DELIVERED,
      pricingMode: DeliveryPricingMode.FLAT,
      deliveryFee: 0,
      scheduledAt: ago(53),
      deliveredAt: ago(53),
      createdAt: ago(60),
      updatedAt: ago(53),
    },
  })

  const inv2 = await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-0002",
      orderId: order2.id,
      customerId: sarahId,
      createdById: janeId,
      issuedAt: ago(54),
      dueDate: ago(47),
      subtotal: 169.0,
      deliveryFee: 0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 169.0,
      amountPaid: 169.0,
      balanceDue: 0,
      status: InvoiceStatus.PAID,
      businessSnapshot: BUSINESS_SNAPSHOT,
      items: {
        create: [
          {
            description: 'Chocolate Fudge Cake — 8" (serves 10–12)',
            quantity: 1,
            unitPrice: 79.0,
            lineTotal: 79.0,
            sortOrder: 0,
          },
          {
            description: 'Victoria Sponge — 6" (serves 6–8)',
            quantity: 2,
            unitPrice: 45.0,
            lineTotal: 90.0,
            sortOrder: 1,
          },
        ],
      },
    },
  })

  await prisma.payment.create({
    data: {
      invoiceId: inv2.id,
      amount: 169.0,
      method: PaymentMethod.CASH,
      paidAt: ago(53),
      recordedById: adminId,
      notes: "Full payment on collection — cash",
    },
  })

  // ── ORDER 3: DELIVERED — David (corporate), large order ──

  const order3 = await prisma.order.create({
    data: {
      orderNumber: "ORD-0003",
      customerId: davidId,
      staffId: janeId,
      createdById: adminId,
      status: OrderStatus.DELIVERED,
      eventDate: ago(28),
      dueDate: ago(29),
      subtotal: 418.0,
      deliveryFee: 12.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 430.0,
      depositAmount: 215.0,
      depositPaid: true,
      customerNotes:
        "Corporate event — company logo to be printed on cake toppers. Invoice to accounts@dwilson.co.uk",
      internalNotes:
        "Client requested delivery by 9am sharp. Parking available at Commerce Street car park.",
      createdAt: ago(45),
      updatedAt: ago(28),
      statusHistory: {
        create: [
          {
            fromStatus: null,
            toStatus: OrderStatus.INQUIRY,
            changedById: adminId,
            note: "Order created",
            createdAt: ago(45),
          },
          {
            fromStatus: OrderStatus.INQUIRY,
            toStatus: OrderStatus.CONFIRMED,
            changedById: adminId,
            note: "50% deposit received — confirmed",
            createdAt: ago(44),
          },
          {
            fromStatus: OrderStatus.CONFIRMED,
            toStatus: OrderStatus.IN_PROGRESS,
            changedById: janeId,
            note: "Production started — all items",
            createdAt: ago(31),
          },
          {
            fromStatus: OrderStatus.IN_PROGRESS,
            toStatus: OrderStatus.READY,
            changedById: janeId,
            note: "Approved — boxed and labelled",
            createdAt: ago(29),
          },
          {
            fromStatus: OrderStatus.READY,
            toStatus: OrderStatus.OUT_FOR_DELIVERY,
            changedById: tomId,
            note: "Tom out for delivery — early start",
            createdAt: ago(28, 3),
          },
          {
            fromStatus: OrderStatus.OUT_FOR_DELIVERY,
            toStatus: OrderStatus.DELIVERED,
            changedById: tomId,
            note: "Delivered at 8:55am — signed by reception",
            createdAt: ago(28),
          },
        ],
      },
      items: {
        create: [
          {
            productVariantId: variantIds['10" (serves 14–16)'],
            productNameSnapshot: "Victoria Sponge",
            variantLabelSnapshot: '10" (serves 14–16)',
            recipeNameSnapshot: 'Victoria Sponge (8")',
            recipeMultiplierUsed: 1.5,
            quantity: 1,
            unitPriceSnapshot: 95.0,
            ingredientCostSnapshot: 5.2,
            laborCostSnapshot: 27.0,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 52.2,
          },
          {
            productVariantId: variantIds['8" Choc Fudge (serves 10–12)'],
            productNameSnapshot: "Chocolate Fudge Cake",
            variantLabelSnapshot: '8" Choc Fudge (serves 10–12)',
            recipeNameSnapshot: 'Chocolate Fudge Cake (8")',
            recipeMultiplierUsed: 1.0,
            quantity: 2,
            unitPriceSnapshot: 79.0,
            ingredientCostSnapshot: 4.8,
            laborCostSnapshot: 30.0,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 54.8,
          },
          {
            productVariantId: variantIds["Lemon Drizzle Large"],
            productNameSnapshot: "Lemon Drizzle Loaf",
            variantLabelSnapshot: "Lemon Drizzle Large",
            recipeNameSnapshot: "Lemon Drizzle Loaf",
            recipeMultiplierUsed: 1.5,
            quantity: 3,
            unitPriceSnapshot: 55.0,
            ingredientCostSnapshot: 4.2,
            laborCostSnapshot: 28.0,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 52.2,
          },
        ],
      },
    },
  })

  await prisma.delivery.create({
    data: {
      orderId: order3.id,
      type: DeliveryType.DELIVERY,
      status: DeliveryStatus.DELIVERED,
      addressId: davidAddr,
      addressSnapshot: {
        line1: "24 Commerce Street",
        line2: "Floor 3",
        city: "Manchester",
        postcode: "M2 4WU",
        country: "IN",
      },
      pricingMode: DeliveryPricingMode.ZONE,
      zoneId: zones["Zone B (10–20 miles)"],
      deliveryFee: 12.0,
      scheduledAt: ago(28, 3),
      deliveredAt: ago(28),
      driverStaffId: tomId,
      driverNotes: "Signed by Rachel at reception. Parking ticket in glove box.",
      createdAt: ago(45),
      updatedAt: ago(28),
    },
  })

  const inv3 = await prisma.invoice.create({
    data: {
      invoiceNumber: "INV-0003",
      orderId: order3.id,
      customerId: davidId,
      createdById: adminId,
      issuedAt: ago(28),
      dueDate: fromNow(2), // 30-day terms — overdue!
      subtotal: 418.0,
      deliveryFee: 12.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 430.0,
      amountPaid: 215.0,
      balanceDue: 215.0,
      status: InvoiceStatus.PARTIALLY_PAID,
      notes: "Balance of £215.00 due within 30 days of delivery. Please reference INV-0003.",
      businessSnapshot: BUSINESS_SNAPSHOT,
      items: {
        create: [
          {
            description: 'Victoria Sponge — 10" (serves 14–16)',
            quantity: 1,
            unitPrice: 95.0,
            lineTotal: 95.0,
            sortOrder: 0,
          },
          {
            description: 'Chocolate Fudge Cake — 8" (serves 10–12)',
            quantity: 2,
            unitPrice: 79.0,
            lineTotal: 158.0,
            sortOrder: 1,
          },
          {
            description: "Lemon Drizzle Loaf — Large",
            quantity: 3,
            unitPrice: 55.0,
            lineTotal: 165.0,
            sortOrder: 2,
          },
          {
            description: "Delivery — Zone B (10–20 miles)",
            quantity: 1,
            unitPrice: 12.0,
            lineTotal: 12.0,
            sortOrder: 3,
          },
        ],
      },
    },
  })

  await prisma.payment.create({
    data: {
      invoiceId: inv3.id,
      amount: 215.0,
      method: PaymentMethod.BANK_TRANSFER,
      reference: "Deposit — DWILSON-CORP-01",
      paidAt: ago(44),
      recordedById: adminId,
      notes: "50% deposit — balance due on delivery",
    },
  })

  // ── ORDER 4: IN_PRODUCTION — Sarah, Red Velvet 8" ──

  const order4 = await prisma.order.create({
    data: {
      orderNumber: "ORD-0004",
      customerId: sarahId,
      staffId: janeId,
      createdById: janeId,
      status: OrderStatus.IN_PROGRESS,
      eventDate: fromNow(3),
      dueDate: fromNow(2),
      subtotal: 88.0,
      deliveryFee: 8.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 96.0,
      depositAmount: 48.0,
      depositPaid: true,
      customerNotes:
        "25th anniversary cake — please write 'Sarah & James, 25 Years' in gold lettering.",
      stockDeducted: false,
      createdAt: ago(5),
      updatedAt: ago(2),
      statusHistory: {
        create: [
          {
            fromStatus: null,
            toStatus: OrderStatus.INQUIRY,
            changedById: janeId,
            note: "Order created",
            createdAt: ago(5),
          },
          {
            fromStatus: OrderStatus.INQUIRY,
            toStatus: OrderStatus.CONFIRMED,
            changedById: janeId,
            note: "Deposit £48 received",
            createdAt: ago(4),
          },
          {
            fromStatus: OrderStatus.CONFIRMED,
            toStatus: OrderStatus.IN_PROGRESS,
            changedById: janeId,
            note: "Started — red velvet baking today",
            createdAt: ago(2),
          },
        ],
      },
      items: {
        create: [
          {
            productVariantId: variantIds['8" Red Velvet (serves 10–12)'],
            productNameSnapshot: "Red Velvet Cake",
            variantLabelSnapshot: '8" Red Velvet (serves 10–12)',
            recipeNameSnapshot: 'Red Velvet Cake (8")',
            recipeMultiplierUsed: 1.0,
            quantity: 1,
            unitPriceSnapshot: 88.0,
            ingredientCostSnapshot: 5.5,
            laborCostSnapshot: 37.5,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 63.0,
          },
        ],
      },
    },
  })

  await prisma.delivery.create({
    data: {
      orderId: order4.id,
      type: DeliveryType.DELIVERY,
      status: DeliveryStatus.SCHEDULED,
      addressId: sarahAddr,
      addressSnapshot: {
        line1: "45 Rose Lane",
        city: "Manchester",
        postcode: "M14 7PQ",
        country: "IN",
      },
      pricingMode: DeliveryPricingMode.ZONE,
      zoneId: zones["Zone A (5–10 miles)"],
      deliveryFee: 8.0,
      scheduledAt: fromNow(3),
      driverStaffId: tomId,
      createdAt: ago(5),
      updatedAt: ago(5),
    },
  })

  // ── ORDER 5: CONFIRMED — Lily, Victoria Sponge 8" ──

  const order5 = await prisma.order.create({
    data: {
      orderNumber: "ORD-0005",
      customerId: lilyId,
      staffId: janeId,
      createdById: adminId,
      status: OrderStatus.CONFIRMED,
      eventDate: fromNow(7),
      dueDate: fromNow(6),
      subtotal: 65.0,
      deliveryFee: 5.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 70.0,
      depositAmount: 35.0,
      depositPaid: true,
      customerNotes:
        "Birthday cake for my daughter — she loves butterflies! Any decoration ideas welcome.",
      createdAt: ago(3),
      updatedAt: ago(2),
      statusHistory: {
        create: [
          {
            fromStatus: null,
            toStatus: OrderStatus.INQUIRY,
            changedById: adminId,
            note: "Order created",
            createdAt: ago(3),
          },
          {
            fromStatus: OrderStatus.INQUIRY,
            toStatus: OrderStatus.CONFIRMED,
            changedById: adminId,
            note: "Deposit £35 received",
            createdAt: ago(2),
          },
        ],
      },
      items: {
        create: [
          {
            productVariantId: variantIds['8" (serves 10–12)'],
            productNameSnapshot: "Victoria Sponge",
            variantLabelSnapshot: '8" (serves 10–12)',
            recipeNameSnapshot: 'Victoria Sponge (8")',
            recipeMultiplierUsed: 1.0,
            quantity: 1,
            unitPriceSnapshot: 65.0,
            ingredientCostSnapshot: 3.5,
            laborCostSnapshot: 22.5,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 46.0,
          },
        ],
      },
    },
  })

  await prisma.delivery.create({
    data: {
      orderId: order5.id,
      type: DeliveryType.DELIVERY,
      status: DeliveryStatus.SCHEDULED,
      addressId: lilyAddr,
      addressSnapshot: {
        line1: "3 Garden Close",
        city: "Manchester",
        postcode: "M20 2KL",
        country: "IN",
      },
      pricingMode: DeliveryPricingMode.ZONE,
      zoneId: zones["Local (0–5 miles)"],
      deliveryFee: 5.0,
      scheduledAt: fromNow(7),
      createdAt: ago(3),
      updatedAt: ago(3),
    },
  })

  // ── ORDER 6: DRAFT — Emma, Chocolate Fudge 6" ──

  await prisma.order.create({
    data: {
      orderNumber: "ORD-0006",
      customerId: emmaId,
      createdById: adminId,
      status: OrderStatus.INQUIRY,
      subtotal: 55.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 55.0,
      depositAmount: 0,
      depositPaid: false,
      customerNotes: "Enquiry only — awaiting confirmation on date and flavour preferences.",
      createdAt: ago(0),
      updatedAt: ago(0),
      items: {
        create: [
          {
            productVariantId: variantIds['6" Choc Fudge (serves 6–8)'],
            productNameSnapshot: "Chocolate Fudge Cake",
            variantLabelSnapshot: '6" Choc Fudge (serves 6–8)',
            recipeNameSnapshot: 'Chocolate Fudge Cake (8")',
            recipeMultiplierUsed: 0.75,
            quantity: 1,
            unitPriceSnapshot: 55.0,
            ingredientCostSnapshot: 3.6,
            laborCostSnapshot: 22.5,
            overheadCostSnapshot: 20.0,
            totalCostSnapshot: 46.1,
          },
        ],
      },
    },
  })
}

// ─────────────────────────────────────────────────────────────────
// 10. EXPENSES
// ─────────────────────────────────────────────────────────────────

async function seedExpenses(suppliers: Record<string, string>, userIds: Record<string, string>) {
  console.log("  → Seeding expenses…")

  const guard = await prisma.expense.findFirst({ where: { title: "Flour & sugar bulk purchase" } })
  if (guard) return

  const adminId = userIds["admin@sweetlayers.com"]
  const janeId = userIds["jane@sweetlayers.com"]

  await prisma.expense.createMany({
    data: [
      {
        title: "Flour & sugar bulk purchase",
        description: "6-week supply of plain flour (25kg) and caster sugar (20kg) from Makro",
        category: ExpenseCategory.INGREDIENTS,
        amount: 85.4,
        expenseDate: ago(60),
        supplierId: suppliers["Makro Wholesale"],
        createdById: janeId,
      },
      {
        title: "KitchenAid mixing bowl set",
        description: "Replacement stainless steel bowl and dough hook attachment",
        category: ExpenseCategory.EQUIPMENT,
        amount: 124.99,
        expenseDate: ago(30),
        createdById: adminId,
      },
      {
        title: "Cake boxes restock",
        description: '100× 8" cake boxes, 50× 6" boxes, 20× 10" boxes from Makro',
        category: ExpenseCategory.PACKAGING,
        amount: 46.8,
        expenseDate: ago(14),
        supplierId: suppliers["Makro Wholesale"],
        createdById: janeId,
      },
      {
        title: "Electricity bill — November",
        description: "Monthly electricity bill — higher than usual due to extended oven usage",
        category: ExpenseCategory.UTILITIES,
        amount: 218.5,
        expenseDate: ago(30),
        isRecurring: true,
        createdById: adminId,
      },
      {
        title: "Vanilla & Co order — extracts and colourings",
        description: "Vanilla extract (2L), red food colouring (500ml), rose water (250ml)",
        category: ExpenseCategory.INGREDIENTS,
        amount: 67.2,
        expenseDate: ago(7),
        supplierId: suppliers["Vanilla & Co"],
        createdById: janeId,
      },
    ],
  })
}

// ─────────────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────────────

async function main() {
  console.log("\n🌱 Starting database seed…\n")

  const userIds = await seedUsers()
  await seedBusinessSettings()
  const zones = await seedDeliveryZones()
  const suppliers = await seedSuppliers()
  const { ids: customerIds, addressIds } = await seedCustomers()
  const ingredients = await seedIngredients(suppliers, userIds["admin@sweetlayers.com"])
  const recipes = await seedRecipes(ingredients)
  const variantIds = await seedProducts(recipes)
  await seedOrders(customerIds, addressIds, variantIds, zones, userIds)
  await seedExpenses(suppliers, userIds)

  console.log("\n✅ Seed complete!\n")
  console.log("─────────────────────────────────────────────────────────────────")
  console.log("  Login credentials:")
  console.log("")
  console.log("  ADMIN  │ admin@sweetlayers.com          │ Admin123!")
  console.log("  STAFF  │ jane@sweetlayers.com           │ Staff123!")
  console.log("  STAFF  │ tom@sweetlayers.com            │ Staff123!")
  console.log("─────────────────────────────────────────────────────────────────")
  console.log("")
  console.log("  Demo data summary:")
  console.log("   • 4 customers (Sarah, Emma, David, Lily)")
  console.log("   • 17 ingredients (2 low-stock: Strawberries, Cake boxes)")
  console.log("   • 4 recipes, 4 products, 10 variants")
  console.log("   • 6 orders: 3 Delivered · 1 In Production · 1 Confirmed · 1 Draft")
  console.log("   • 3 invoices: 2 Paid · 1 Partially Paid (balance overdue)")
  console.log("   • 5 expenses")
  console.log("")
  console.log("  ⚠️  Change all passwords immediately in production!\n")
}

main()
  .catch((err) => {
    console.error("\n❌ Seed failed:", err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
