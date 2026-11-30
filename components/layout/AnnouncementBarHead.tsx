import { BAR_CLOSED_CLASS, BAR_CLOSED_DAYS, BAR_CLOSED_KEY, announcementBarDefaults, barCssVars, barHead } from "./announcement-bar"

/**
 * Goes in <head> (app/layout.tsx), for the announcement bar (AnnouncementBar.tsx):
 * - its sizes and speed as CSS variables (from announcement-bar.ts)
 * - a tiny script that hides the bar before the first paint if it was closed in the last 7 days
 */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\u003c")
const headScript = `(${barHead.toString()})(${json(BAR_CLOSED_KEY)},${json(BAR_CLOSED_DAYS)},${json(BAR_CLOSED_CLASS)})`
const cssVars = Object.entries(barCssVars(announcementBarDefaults))
  .map(([k, v]) => `${k}:${v}`)
  .join(";")

export function AnnouncementBarHead() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: `:root{${cssVars}}` }} />
      <script dangerouslySetInnerHTML={{ __html: headScript }} />
    </>
  )
}
