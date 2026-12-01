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
    url: "https://www.instagram.com/stay.coffeeplace/",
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
    kicker: "FOR ANOTHER CUP",
    /** Footer link list. "contact" is added after these by the footer (WhatsApp if set, else visit). */
    links: [
      { label: "our story", href: "/#story" },
      { label: "menu", href: "/menu" },
      { label: "our corner", href: "/#corner" },
      { label: "visit", href: "/#visit" },
    ],
    contact: { label: "contact", fallbackHref: "/#visit" },
    linksLabel: "footer",
    /**
     * Social icons, in this order. Leave a url empty ("") to hide that icon.
     * whatsapp: a wa.me link, e.g. "https://wa.me/201234567890" — also used by the "contact" link.
     */
    social: {
      instagram: { label: "stay. on instagram", url: "https://www.instagram.com/stay.coffeeplace/" },
      tiktok: { label: "stay. on tiktok", url: "" },
      whatsapp: { label: "message stay. on whatsapp", url: "" },
      maps: { label: "stay. on google maps", url: "https://maps.app.goo.gl/hZysj38PobbQ6qmS6" },
    },
    socialLabel: "stay. elsewhere",
    signup: {
      title: "be a regular.",
      subtitle: "new drinks, first. once a month.",
      emailLabel: "your email",
      placeholder: "your email",
      submit: "sign up",
      sending: "sending…",
      success: "almost there. check your inbox to confirm.",
      error: "that didn't work, try again",
      invalid: "that email doesn't look right",
      notConfigured: "sign-ups open soon",
      tooMany: "easy there. try again in a bit.",
    },
    /** "{year}" becomes the current year */
    copyright: "© {year} stay. coffee place",
    credit: { before: "developed by", name: "aevik", url: "#" }, // [ AEVIK URL ] — placeholder, replace with the real link
    signoff: "see you for another cup.",
  },

  /** The "page not found" page (app/not-found.tsx), shown for any address that doesn't exist */
  notFound: {
    metaTitle: "page not found",
    label: "404",
    title: "this cup's empty.",
    line: "the page you're looking for isn't here. maybe it went for a refill.",
    home: "back home",
    menu: "see the menu",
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
