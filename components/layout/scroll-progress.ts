/**
 * Settings for the scroll progress line (components/layout/ScrollProgress.tsx).
 * Dev: tune these live with ?tune=progress, then "copy values" and paste them here.
 *
 * Desktop (1024px and up): a thin line on the right edge, with a tick per section (hover: its name, click: go there).
 * Phones / tablets: only a hair-thin 2px line, no ticks, nothing to touch.
 */

/** the colours the fill may use (all existing brand colours); on dark bands the whole line turns cream */
export const progressFillColors = ["roast", "espresso", "cherry"] as const
export type ProgressFill = (typeof progressFillColors)[number]

export const scrollProgressDefaults = {
  /** line thickness on desktop, px (phones are always 2px) */
  lineWidth: 2,
  /** line length, % of the screen height (centred) */
  height: 40,
  /** distance from the right edge of the screen, px (desktop; phones sit 4px in) */
  edge: 24,
  /** how strong the faint track is (0–1) */
  trackOpacity: 0.18,
  /** the colour of the fill and ticks on light sections */
  fill: "roast" as ProgressFill,
  /** tick length, px */
  tickSize: 9,
  /** gap between a tick and its name, px */
  labelOffset: 14,
  /** show the hair-thin line on phones / tablets */
  showOnPhone: true,
}
export type ScrollProgressTuning = typeof scrollProgressDefaults

/** the values the CSS reads (set on .scroll-progress) */
export function scrollProgressCssVars(t: ScrollProgressTuning): Record<string, string> {
  return {
    "--sp-w": `${t.lineWidth}px`,
    "--sp-h": `${t.height}vh`,
    "--sp-edge": `${t.edge}px`,
    "--sp-track": String(t.trackOpacity),
    "--sp-fill": `var(--color-${t.fill})`,
    "--sp-tick": `${t.tickSize}px`,
    "--sp-label": `${t.labelOffset}px`,
  }
}
