/**
 * The announcement bar above the nav (components/layout/AnnouncementBar.tsx).
 * Same bar on every page; only the words change.
 *   home + every other page → the "house stamp" (one warm line, the whole bar links to the map)
 *   /menu                   → the slow ticker of menu highlights
 */
import { site } from "./site"

export const announcement = {
  /** what screen readers call the bar */
  label: "announcement",
  closeLabel: "close announcement",

  stamp: {
    title: "the wait is over.",
    line: "now open in maadi",
    href: site.contact.mapsUrl,
    /** screen readers: the link opens a new tab */
    linkLabel: "the wait is over. now open in maadi. open the map (new tab)",
  },

  menu: {
    // PLACEHOLDER: waiting for the client to confirm these menu highlights
    ticker: [
      "new: [ NEW DRINK ]",
      "v60 of the week: [ BEAN / ORIGIN ]",
      "v60, poured by hand",
      "stay for another cup",
    ],
    /** read by screen readers instead of the moving strip (the items above, as one plain sentence) */
    srIntro: "on the menu now:",
  },
}
