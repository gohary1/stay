// All visual themes for the studio
// Pass theme name in client config to switch visual identity

export const themes = {
  "black-gold": {
    name: "Black & Gold Luxury",
    bg: "#0A0804",
    bgSurface: "#1C1812",
    accent: "#C9A84C",
    accentDim: "#6b5a2e",
    text: "#F5EDD8",
    textDim: "#6B5B3E",
    border: "rgba(201,168,76,0.15)"
  },
  "blush-ivory": {
    name: "Blush & Ivory Romance",
    bg: "#FDF8F4",
    bgSurface: "#F5EAE2",
    accent: "#C4917A",
    accentDim: "#8B5E52",
    text: "#2C1810",
    textDim: "#8B5E52",
    border: "rgba(196,145,122,0.2)"
  },
  "midnight-silver": {
    name: "Midnight & Silver",
    bg: "#0E0E18",
    bgSurface: "#161624",
    accent: "#6B7FA3",
    accentDim: "#3d4d6b",
    text: "#F0F4FF",
    textDim: "#6B7FA3",
    border: "rgba(107,127,163,0.2)"
  },
  "obsidian-white": {
    name: "Obsidian & White (Brand/Corporate)",
    bg: "#080808",
    bgSurface: "#0A0A0A",
    accent: "#FFFFFF",
    accentDim: "rgba(255,255,255,0.4)",
    text: "#FFFFFF",
    textDim: "rgba(255,255,255,0.5)",
    border: "rgba(255,255,255,0.08)"
  }
} as const

export type ThemeName = keyof typeof themes
export type Theme = typeof themes[ThemeName]
