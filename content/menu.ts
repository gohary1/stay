/**
 * The to-sip menu. Single source of truth for prices and descriptions —
 * the homepage (signatures, menu preview, cold foams) and /menu all read from here.
 */

export type MenuFlag = "signature" | "cubes-blended"

/** A single price, or a Regular / Large pair. Prices in Egyptian pounds (LE). */
export type MenuPrice = number | { regular: number; large: number }

export type MenuItem = {
  id: string
  name: string
  price: MenuPrice
  description?: string
  /** small extra line under the name, e.g. "also sugar-free" */
  note?: string
  flags?: MenuFlag[]
}

export type MenuCategoryId =
  | "black-coffee"
  | "white-shots"
  | "matcha"
  | "iced-drinks"
  | "non-coffee"
  | "add-ons"
  | "cold-foams"

export type MenuCategory = {
  id: MenuCategoryId
  /** lowercase section title */
  title: string
  /** Caveat side note */
  note: string
  /** optional colour for the title (matcha only) */
  tone?: "matcha"
  items: MenuItem[]
}

export const menu: MenuCategory[] = [
  {
    id: "black-coffee",
    title: "black coffee",
    note: "straight up.",
    items: [
      { id: "espresso", name: "Espresso", price: 90, description: "A rich, concentrated coffee shot with a bold finish." },
      { id: "americano", name: "Americano", price: 110, description: "Smooth espresso balanced with hot water for a lighter cup." },
      { id: "v60", name: "V60 (Filter Coffee)", price: 220, description: "A carefully brewed coffee with a clean, delicate flavor." },
      {
        id: "warm-clouded-americano",
        name: "Warm Clouded Americano",
        price: 160,
        description: "A bold, warm Americano with a soft, creamy finish.",
        flags: ["signature"],
      },
    ],
  },
  {
    id: "white-shots",
    title: "white shots",
    note: "a little milk, a lot of comfort.",
    items: [
      { id: "macchiato", name: "Macchiato", price: 115, description: "A bold espresso softened with a delicate touch of milk." },
      { id: "cortado", name: "Cortado", price: 140, description: "Equal parts espresso and milk, balanced in every sip." },
      { id: "flat-white", name: "Flat White", price: 140, description: "Rich espresso blended with velvety milk for a smooth finish." },
      { id: "cappuccino", name: "Cappuccino", price: 145, description: "A classic blend of espresso, steamed milk, and airy foam." },
      { id: "latte", name: "Latte", price: 150, description: "Smooth espresso meets creamy milk in this everyday favorite." },
      { id: "spanish-latte", name: "Spanish Latte", price: 170, description: "A creamy espresso favorite with a touch of sweet richness." },
      { id: "mocha", name: "Mocha", price: 190, description: "A comforting blend of espresso, chocolate, and smooth milk." },
      {
        id: "honey-cinnamon-latte",
        name: "Honey Cinnamon Latte",
        price: 240,
        description: "A cozy latte sweetened with honey and a hint of cinnamon.",
        flags: ["signature"],
      },
    ],
  },
  {
    id: "matcha",
    title: "matcha",
    note: "green, calm, and creamy.",
    tone: "matcha",
    items: [
      { id: "hot-matcha", name: "Hot Matcha", price: 180, description: "Earthy matcha whisked into a warm, smooth, comforting cup." },
      {
        id: "iced-matcha",
        name: "Iced Matcha",
        price: { regular: 150, large: 170 },
        description: "Fresh, earthy matcha served chilled for a refreshing moment.",
        flags: ["cubes-blended"],
      },
      {
        id: "strawberry-matcha",
        name: "Strawberry Matcha",
        price: { regular: 170, large: 190 },
        description: "Earthy matcha meets sweet strawberry in a colorful, creamy blend.",
        flags: ["cubes-blended"],
      },
      {
        id: "strawberry-cream-matcha",
        name: "Strawberry Cream Matcha",
        price: 270,
        description: "Smooth, earthy matcha layered with sweet strawberry and a creamy finish.",
        flags: ["signature"],
      },
    ],
  },
  {
    id: "iced-drinks",
    title: "iced drinks",
    note: "for the warm afternoons.",
    items: [
      { id: "iced-americano", name: "Iced Americano", price: 120, description: "Bold espresso served over ice for a crisp, refreshing sip." },
      { id: "iced-filter", name: "Iced Filter", price: 220, description: "A refreshing cold coffee with a clean, delicate taste." },
      {
        id: "banana-latte",
        name: "Banana Latte",
        price: 230,
        description: "A creamy latte with a naturally sweet banana twist.",
        flags: ["signature"],
      },
      {
        id: "clouded-americano",
        name: "Clouded Americano",
        price: 170,
        description: "A bold iced Americano with a soft, creamy finish.",
        flags: ["signature"],
      },
      {
        id: "iced-latte",
        name: "Iced Latte",
        price: { regular: 140, large: 160 },
        description: "Smooth espresso and chilled milk come together over ice.",
        flags: ["cubes-blended"],
      },
      {
        id: "iced-spanish-latte",
        name: "Iced Spanish Latte",
        price: { regular: 145, large: 165 },
        description: "A chilled, creamy espresso with a touch of sweetness.",
        flags: ["cubes-blended"],
      },
      {
        id: "iced-mocha",
        name: "Iced Mocha",
        price: { regular: 200, large: 220 },
        description: "Rich chocolate and espresso blended with chilled, creamy milk.",
      },
    ],
  },
  {
    id: "non-coffee",
    title: "non-coffee",
    note: "no coffee? no problem.",
    items: [
      {
        id: "chai-latte",
        name: "Chai Latte",
        price: 220,
        description: "A warming blend of aromatic spices and creamy milk.",
        flags: ["signature"],
      },
      {
        id: "raspberry-iced-tea",
        name: "Raspberry Iced Tea",
        price: { regular: 130, large: 155 },
        description: "Chilled tea with a sweet, tangy raspberry flavor.",
        flags: ["cubes-blended"],
      },
      {
        id: "peach-iced-tea",
        name: "Peach Iced Tea",
        price: { regular: 130, large: 155 },
        description: "Refreshing iced tea with a delicate, fruity peach flavor.",
      },
      { id: "english-breakfast", name: "English Breakfast Tea", price: 90, description: "A full-bodied black tea made for a comforting cup." },
      { id: "earl-grey", name: "Earl Grey Tea", price: 90, description: "A fragrant black tea with delicate notes of bergamot." },
      { id: "green-tea", name: "Green Tea", price: 90, description: "A light, delicate brew with a clean, refreshing finish." },
      { id: "lemon-ginger", name: "Lemon & Ginger Infusion", price: 100, description: "A bright, warming infusion with zesty lemon and ginger." },
      {
        id: "blueberry-raspberry",
        name: "Blueberry & Raspberry Infusion",
        price: 100,
        description: "A fruity infusion bringing together sweet blueberry and raspberry notes.",
      },
      { id: "chamomile", name: "Organic Chamomile", price: 90, description: "A gentle floral infusion for a quiet, calming moment." },
    ],
  },
  {
    id: "add-ons",
    title: "add-ons",
    note: "make it yours.",
    items: [
      { id: "caramel-syrup", name: "Caramel Syrup", price: 40, note: "also sugar-free" },
      { id: "vanilla-syrup", name: "Vanilla Syrup", price: 40, note: "also sugar-free" },
      { id: "hazelnut-syrup", name: "Hazelnut Syrup", price: 40, note: "also sugar-free" },
      { id: "salted-vanilla-syrup", name: "Salted Vanilla Syrup", price: 40 },
      { id: "salted-caramel-syrup", name: "Salted Caramel Syrup", price: 40 },
      { id: "chocolate-sauce", name: "Chocolate Sauce", price: 40 },
      { id: "condensed-milk", name: "Condensed Milk", price: 40 },
      { id: "honey", name: "Honey", price: 30 },
    ],
  },
  {
    id: "cold-foams",
    title: "cold top foams",
    note: "take it to the next level.",
    items: [
      {
        id: "salted-caramel-cold-foam",
        name: "Salted Caramel Cold Foam",
        price: 50,
        description: "A creamy, airy topping with sweet caramel and a hint of salt.",
      },
      {
        id: "salted-vanilla-cold-foam",
        name: "Salted Vanilla Cold Foam",
        price: 50,
        description: "A smooth, creamy foam with sweet vanilla and a subtle salty finish.",
      },
      {
        id: "banana-cold-foam",
        name: "Banana Cold Foam",
        price: 50,
        description: "A light, creamy topping with a naturally sweet banana flavor.",
      },
      {
        id: "date-cold-foam",
        name: "Date Cold Foam",
        price: 50,
        description: "A velvety foam with the rich, mellow sweetness of dates.",
      },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

export function getCategory(id: MenuCategoryId): MenuCategory {
  const category = menu.find((c) => c.id === id)
  if (!category) throw new Error(`Unknown menu category: ${id}`)
  return category
}

export function getItem(id: string): MenuItem {
  for (const category of menu) {
    const item = category.items.find((i) => i.id === id)
    if (item) return item
  }
  throw new Error(`Unknown menu item: ${id}`)
}

export function isSized(price: MenuPrice): price is { regular: number; large: number } {
  return typeof price === "object"
}

/** Lowest price — what goes on the price pill ("from 130" for sized drinks). */
export function basePrice(price: MenuPrice): number {
  return isSized(price) ? price.regular : price
}
