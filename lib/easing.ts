/**
 * The site's easing presets. Use these for every new or edited animation
 * (CSS: paste the value; JS / Web Animations: import `easings`).
 * Older animations still carry their own curves until they're switched over.
 */
export const easings = {
  "soft landing": "cubic-bezier(0.16, 1, 0.3, 1)",
  snappy: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  smooth: "cubic-bezier(0.65, 0, 0.35, 1)",
  bouncy: "cubic-bezier(0.34, 1.56, 0.64, 1)",
} as const

export type EasingName = keyof typeof easings
export const easingNames = Object.keys(easings) as EasingName[]
