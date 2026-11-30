/**
 * Reviews band numbers. Production reads these as they are.
 * In development, ?tune=reviews opens sliders for them (dev/reviews-tune.tsx); its "copy values"
 * button gives back JSON in exactly this shape, so a tuned set can be pasted straight in here.
 */
export type ReviewsTuning = {
  /** seconds for one full loop of the top row (drifts left) */
  rowASeconds: number
  /** seconds for one full loop of the bottom row (drifts right) */
  rowBSeconds: number
  /** card width in px (never wider than 80% of the screen) */
  cardWidth: number
  /** space between cards and between the two rows, in px */
  gap: number
}

export const reviewsDefaults: ReviewsTuning = {
  rowASeconds: 55,
  rowBSeconds: 65,
  cardWidth: 300,
  gap: 18,
}

/** the CSS variables the band reads (app/globals.css, .reviews) */
export const reviewsVars = (t: ReviewsTuning): Record<string, string> => ({
  "--reviews-a": `${t.rowASeconds}s`,
  "--reviews-b": `${t.rowBSeconds}s`,
  "--reviews-card-w": `${t.cardWidth}px`,
  "--reviews-gap": `${t.gap}px`,
})
