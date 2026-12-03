/**
 * The hover system's numbers, in one place (letter wave, coffee fill, magnetic buttons, press squash, chip pour).
 * They become CSS variables on <html> (app/layout.tsx), read by the "hover system" block at the end of
 * app/globals.css and by components/layout/Magnetic.tsx.
 *
 * Dev: tune live with /?tune=hover, then "copy values" and paste them here (hoverDefaults).
 */
export const hoverDefaults = {
  /** letter wave: how high each letter hops, px */
  waveHeight: 6,
  /** letter wave: gap between one letter and the next, ms */
  waveDelay: 25,
  /** letter wave: time for one letter's hop, ms */
  waveDuration: 300,
  /** coffee fill: time for the fill to rise, ms */
  fillDuration: 500,
  /** coffee fill: how curved the liquid's top is, px */
  fillCurve: 12,
  /** magnetic: how far the button follows the cursor sideways (0.25 = a quarter of the distance) */
  magnetX: 0.25,
  /** … and up/down */
  magnetY: 0.35,
  /** magnetic: the most the button ever moves, px */
  magnetMax: 8,
  /** press squash: the size while pressed (1 = no squash) */
  pressScale: 0.96,
  /** chip pour: time for the fill to grow, ms */
  chipDuration: 350,
}
export type HoverTuning = typeof hoverDefaults

export function hoverCssVars(t: HoverTuning): Record<string, string> {
  return {
    "--hv-wave-h": `${t.waveHeight}px`,
    "--hv-wave-delay": `${t.waveDelay}ms`,
    "--hv-wave-dur": `${t.waveDuration}ms`,
    "--hv-fill-dur": `${t.fillDuration}ms`,
    "--hv-fill-curve": `${t.fillCurve}px`,
    "--hv-mag-x": String(t.magnetX),
    "--hv-mag-y": String(t.magnetY),
    "--hv-mag-max": `${t.magnetMax}px`,
    "--hv-press": String(t.pressScale),
    "--hv-chip-dur": `${t.chipDuration}ms`,
  }
}

/** `:root{…}` for a <style> in the page head */
export const hoverRootCss = (t: HoverTuning = hoverDefaults) =>
  `:root{${Object.entries(hoverCssVars(t))
    .map(([k, v]) => `${k}:${v}`)
    .join(";")}}`
