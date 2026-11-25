/** Copy for the /menu page. Menu items live in content/menu.ts. */

export const menuPage = {
  meta: {
    title: "menu",
    description:
      "The full to-sip menu at stay.: black coffee, white shots, matcha, iced drinks, non-coffee, add-ons and cold foams. Prices in Egyptian pounds.",
  },
  label: "THE TO-SIP MENU",
  title: "take your time.",
  body: "Everything on the menu, in one place. Prices in Egyptian pounds.",
  categoryNavLabel: "Jump to a menu section",
  /** Short pill labels for the sticky category row (falls back to the category title). */
  shortLabels: {
    "cold-foams": "cold foams",
  } as Record<string, string>,
  closing: "a cozy corner, your favorite cup, and a little time for yourself.",
}
