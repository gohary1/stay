import type { ThemeName } from "./themes"

export interface ClientConfig {
  meta: {
    projectName: string
    service: "wedding" | "birthday" | "anniversary" | "brand-event" | "product" | "corporate"
    theme: ThemeName
    language?: "en" | "ar" | "both"
  }
  couple?: {
    name1: string
    name2: string
    monogram: string
  }
  brand?: {
    name: string
    tagline: string
    logo?: string
  }
  event: {
    date: string
    time?: string
    timezone?: string
    title?: string
    verse?: string
    eyebrow?: string
  }
  venue?: {
    name: string
    address: string
    mapsUrl: string
    dressCode?: string
  }
  story?: Array<{
    year: string
    title: string
    desc: string
    side?: "left" | "right"
  }>
  gallery?: string[]
  music?: {
    enabled: boolean
    file?: string
    label?: string
  }
  rsvp?: {
    enabled: boolean
    deadline?: string
    endpoint?: string
  }
  hero?: {
    imageDesktop?: string
    imageMobile?: string
    videoUrl?: string
    overlayOpacity?: number
  }
  effects: {
    particles?: boolean
    horizontalGallery?: boolean
    pinnedTimeline?: boolean
    customCursor?: boolean
    cursorGlow?: boolean
    pageTransition?: boolean
    scrollFrameAnimation?: boolean
  }
}

/** One guest review (content/reviews.ts). */
export type Review = {
  quote: string
  name: string
  /** 1 to 5 */
  stars: 1 | 2 | 3 | 4 | 5
  /** true = made-up text for layout tests. Production hides every card while any review has this. */
  placeholder?: boolean
}
