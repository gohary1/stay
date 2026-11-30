/**
 * Site-wide content: brand, contact details, navigation, SEO and small UI words.
 * Anything in [ SQUARE BRACKETS ] is a placeholder still to fill (see README).
 */

export const site = {
  name: "stay.",
  legalName: "stay. coffee place",
  tagline: "FOR ANOTHER CUP",
  /** Final domain. Used for canonical URLs, Open Graph and schema.org. */
  url: "https://stay-coffee.vercel.app", // [ SITE URL ] — replace with the real domain

  instagram: {
    handle: "@stay.coffeeplace",
    url: "https://instagram.com/stay.coffeeplace",
  },

  contact: {
    address: "Victoria Villa, Sarayat Al Gharbeyah, Maadi, Cairo",
    /** Short form for schema.org — street / area / city */
    city: "Cairo",
    country: "EG",
    hours: "[ OPENING HOURS ]",
    /** Google Maps share link for "get directions" */
    mapsUrl: "https://maps.app.goo.gl/hZysj38PobbQ6qmS6",
    phone: "[ PHONE ]",
  },

  seo: {
    title: "stay. — for another cup",
    titleTemplate: "%s · stay.",
    description:
      "A cozy coffee place in Egypt. Your favorite cup, a quiet corner, and a little time for yourself. Signature lattes, matcha, V60 and more.",
    ogAlt: "stay. — for another cup",
  },

  nav: {
    links: [
      { label: "menu", href: "/menu" },
      { label: "our corner", href: "/#corner" },
      { label: "visit", href: "/#visit" },
    ],
    cta: { label: "find us", href: "/#visit" },
    openMenu: "open menu",
    closeMenu: "close menu",
    homeLabel: "stay. home",
  },

  footer: {
    copyright: "© 2026 stay. coffee place",
    links: [
      { label: "menu", href: "/menu" },
      { label: "visit", href: "/#visit" },
      { label: "instagram", href: "https://instagram.com/stay.coffeeplace" },
    ],
  },

  /** Small words used inside components */
  ui: {
    currency: "LE",
    from: "from",
    regular: "Regular",
    large: "Large",
    signature: "Signature",
    cubesBlended: "Cubes & Blended",
  },
} as const

export type NavLink = { label: string; href: string }
