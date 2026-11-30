import type { Review } from "@/lib/types"

/** "tell us about your first cup." — the reviews band on the home page. */
export const reviewsSection = {
  id: "reviews",
  title: "tell us about your first cup.",
  cta: {
    label: "leave a review",
    // TODO: swap for the Google reviews link when it arrives
    href: "https://maps.app.goo.gl/hZysj38PobbQ6qmS6",
  },
  /** small tag shown above the cards while any review is a placeholder */
  placeholderTag: "placeholder reviews",
}

/**
 * PLACEHOLDERS — layout test only, not real people. They show on the live site too for now,
 * always under the "placeholder reviews" tag. Replace them with real reviews (and drop `placeholder`)
 * before launch; the tag disappears once none are left.
 */
export const reviews: Review[] = [
  { quote: "the v60 here is the slowest, best ten minutes of my week.", name: "placeholder · mariam", stars: 5, placeholder: true },
  { quote: "came for one coffee, stayed for three. the name is a warning.", name: "placeholder · omar", stars: 5, placeholder: true },
  { quote: "the berry danish should be illegal.", name: "placeholder · nour", stars: 5, placeholder: true },
  { quote: "quiet, warm, and the window seat is perfect for reading.", name: "placeholder · karim", stars: 4, placeholder: true },
  {
    quote: "feels like a friend's living room that happens to make great coffee.",
    name: "placeholder · salma",
    stars: 5,
    placeholder: true,
  },
  { quote: "finally a place in maadi where nobody rushes you out.", name: "placeholder · youssef", stars: 5, placeholder: true },
]
