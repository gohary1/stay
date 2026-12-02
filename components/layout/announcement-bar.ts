/**
 * Settings for the announcement bar (components/layout/AnnouncementBar.tsx).
 * Dev: tune these live on any page with ?tune=bar, then "copy values" and paste them here.
 */

export const announcementBarDefaults = {
  /** bar height from 640px wide, px */
  height: 46,
  /** bar height on phones (under 640px), px */
  heightPhone: 40,
  /** the ticker (/menu): seconds for one full loop. Higher = slower */
  tickerSeconds: 45,
  /** how far the → nudges right on hover, px */
  nudge: 12,
}
export type AnnouncementBarTuning = typeof announcementBarDefaults

/** the values as CSS variables, set on <html> so the hero can subtract the bar's height too */
export function barCssVars(t: AnnouncementBarTuning): Record<string, string> {
  return {
    "--bar-h-desktop": `${t.height}px`,
    "--bar-h-phone": `${t.heightPhone}px`,
    "--bar-ticker": `${t.tickerSeconds}s`,
    "--bar-nudge": `${t.nudge}px`,
  }
}

/** localStorage: when the visitor closed the bar (ms timestamp) */
export const BAR_CLOSED_KEY = "stay-bar-closed"
export const BAR_CLOSED_DAYS = 7
/** <html> class while the bar is closed: hides it and sets --bar-h to 0 (app/globals.css) */
export const BAR_CLOSED_CLASS = "bar-closed"

/**
 * Runs in <head> before the first paint (as an inline script, so it must be self-contained):
 * closed less than 7 days ago → hide the bar straight away, so it never flashes in and jumps away.
 */
export function barHead(key: string, days: number, cls: string) {
  try {
    const t = Number(localStorage.getItem(key))
    if (t && Date.now() - t < days * 864e5) document.documentElement.classList.add(cls)
    else if (t) localStorage.removeItem(key)
  } catch {}
}
