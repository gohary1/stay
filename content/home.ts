/**
 * Homepage copy, one block per section, in page order.
 * Prices and drink descriptions come from content/menu.ts.
 */
import type { MenuCategoryId } from "./menu"

export const hero = {
  label: "FOR ANOTHER CUP",
  title: "stay a little longer.",
  body: "A cozy corner, your favorite cup, and a little time for yourself. That's what we're here for.",
  primary: { label: "see the menu", href: "/menu" },
  secondary: { label: "find us", href: "/#visit" },
  image: {
    src: "/images/hero-cup.jpg", // drop the real photo here
    alt: "A cup of coffee on the counter at stay., in soft morning light",
    placeholder: "[ photo — a cup on the counter, soft morning light ]",
  },
  /** 3D cup shown in place of the hero photo */
  model: {
    src: "/models/stay_cup_animated.glb",
    alt: "A 3D stay. iced coffee cup with the stay. logo, bubbles rising inside. Drag to turn it.",
    hint: "drag to turn me.",
  },
  sticker: "one more? we won't tell.",
}

export const whyStay = {
  label: "WHY STAY",
  statement:
    "a little moment to slow down, enjoy something lovely, and find comfort in the simple things.",
  signoff: "— that's the whole idea.",
}

export const signatures = {
  label: "OUR SIGNATURES",
  title: "the ones people come back for.",
  side: "Made only here. Start with one — you'll be back for the rest.",
  /** Menu item ids, in display order. `description` overrides the menu text on the homepage only. */
  items: [
    { id: "chai-latte", image: "/images/signature-chai-latte.jpg" },
    { id: "honey-cinnamon-latte", image: "/images/signature-honey-cinnamon-latte.jpg" },
    {
      id: "banana-latte",
      image: "/images/signature-banana-latte.jpg",
      description: "A creamy iced latte with a naturally sweet banana twist.",
    },
    {
      id: "strawberry-cream-matcha",
      image: "/images/signature-strawberry-cream-matcha.jpg",
      description: "Earthy matcha layered with sweet strawberry and a creamy finish.",
    },
    { id: "clouded-americano", image: "/images/signature-clouded-americano.jpg" },
  ] as { id: string; image: string; description?: string }[],
  imagePlaceholder: "[ drink photo ]",
}

export const menuPreview = {
  label: "THE TO-SIP MENU",
  title: "something for every kind of day.",
  body: "Black, white, green or iced — and plenty for the non-coffee people too.",
  tablistLabel: "Menu categories",
  /** Each tab can show one or more menu categories. */
  tabs: [
    { id: "black-coffee", label: "black coffee", categories: ["black-coffee"] },
    { id: "white-shots", label: "white shots", categories: ["white-shots"] },
    { id: "matcha", label: "matcha", categories: ["matcha"] },
    { id: "iced-drinks", label: "iced drinks", categories: ["iced-drinks"] },
    { id: "non-coffee", label: "non-coffee", categories: ["non-coffee"] },
    { id: "add-ons", label: "add-ons", categories: ["add-ons", "cold-foams"] },
  ] as { id: string; label: string; categories: MenuCategoryId[] }[],
  defaultTab: "white-shots",
  cta: { label: "see the full menu", href: "/menu" },
}

export const makeItYours = {
  label: "ADD-ONS & COLD FOAMS",
  title: "your cup, your way.",
  body: "Add a syrup (sugar-free too), a drizzle of honey, or crown it with a cold foam. Small changes, big difference.",
  note: "syrups & sauces · 40 LE · honey · 30 LE",
  foams: [
    "salted-caramel-cold-foam",
    "salted-vanilla-cold-foam",
    "banana-cold-foam",
    "date-cold-foam",
  ],
}

export const ourCorner = {
  label: "OUR CORNER · POUR-OVER",
  title: "good things drip slow.",
  subline: "a perfect v60, poured by hand, every single cup.",
  side: "A slow bar, a few good seats by the window, and nowhere you need to be. Watch your coffee get poured, then take all the time you want with it.",
  /** the 3D chapter film (components/home/V60Film.tsx) */
  pour: {
    src: "/models/stay_pour_animated_v6.glb",
    alt: "A 3D glass carafe pouring hot coffee into a paper cup, steam rising, on a loop.",
    sticker: "worth the wait.",
    loading: "brewing…",
    error: "the pour couldn't load.",
    scrollHint: "scroll",
  },
  /**
   * The four v60 steps = the film's four chapters (also the giant words behind the model).
   * TODO: confirm with client before launch
   */
  steps: [
    { title: "grind", line: "fresh, right before your cup" },
    { title: "bloom", line: "a little water, let it breathe" },
    { title: "pour", line: "slow circles, by hand" },
    { title: "wait", line: "three minutes, never rushed" },
  ],
  /** the two arch photos under the stage (left + right of the paragraph) */
  images: [
    { src: "/images/corner-space.jpg", alt: "Inside stay.", placeholder: "[ the space ]", shape: "arch-top" },
    {
      src: "/images/corner-window-seat.jpg",
      alt: "A cozy seat by the window",
      placeholder: "[ a cozy seat by the window ]",
      shape: "arch-bottom",
    },
  ] as { src: string; alt: string; placeholder: string; shape: "arch-top" | "arch-bottom" }[],
}

export const visit = {
  label: "VISIT",
  title: "come by. stay a while.",
  whereLabel: "Where",
  whenLabel: "When",
  sayHiLabel: "Say hi",
  directions: { label: "get directions" },
  instagram: { label: "message us on instagram" },
  map: {
    placeholder: "[ map — styled in cream & brown ]",
  },
}
