"use client"

/**
 * DEV ONLY — hero tuning panel. Opens on http://localhost:3000/?tune while `npm run dev` runs.
 * HeroCup.tsx loads this file only inside a NODE_ENV === "development" check, so it never ships.
 *
 * It edits the set of values for the screen you're on (phone / tablet / laptop / bigScreen, see
 * components/home/hero-tuning.ts). Desktop sets also remember the width they were tuned at.
 * Layout changes show instantly (a <style> tag with the same CSS production uses).
 * Cup values are StayCup props: sent to HeroCup 400 ms after the last change, because every change
 * rebuilds the cup (reloads the model).
 * Values are kept in localStorage; "reset" clears that and goes back to heroTuningDefaults.
 * "copy values" copies all four sets, in exactly the shape of heroTuningDefaults.
 */

import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react"
import { createPortal } from "react-dom"
import {
  bandAt,
  heroCupLook,
  heroTuningCss,
  heroTuningDefaults,
  type Band,
  type CupLook,
  type HeroLook,
  type HeroTuning,
} from "../hero-tuning"

const STORAGE_KEY = "stay:hero-tuning-v2"
const bandLabel: Record<Band, string> = { phone: "phone", tablet: "tablet", laptop: "laptop", bigScreen: "big screen" }

type NumKey = { [K in keyof HeroLook]: HeroLook[K] extends boolean ? never : K }[keyof HeroLook]
type Row = { key: NumKey; label: string; min: number; max: number; step: number; unit?: string; note?: string }

const isDesktop = (b: Band) => b === "laptop" || b === "bigScreen"

function layoutRows(band: Band): Row[] {
  const desktop = isDesktop(band)
  return [
    desktop
      ? { key: "cupWidth", label: "cup size", min: 200, max: 700, step: 1, unit: "px" }
      : band === "phone"
        ? { key: "cupWidth", label: "cup size", min: 30, max: 95, step: 0.5, unit: "vw", note: "% of width" }
        : { key: "cupWidth", label: "cup size", min: 15, max: 55, step: 0.5, unit: "vw", note: "% of width" },
    { key: "cupOffsetY", label: "cup up/down", min: -120, max: 120, step: 1, unit: "px" },
    band === "phone"
      ? { key: "headlineSize", label: "headline size", min: 8, max: 25, step: 0.1, unit: "vw" }
      : { key: "headlineSize", label: "headline size", min: 6, max: 16, step: 0.1, unit: "vw" },
    { key: "headlineLineHeight", label: "line spacing", min: 0.8, max: 1.1, step: 0.01 },
    { key: "floaterBlur", label: "floaters blur", min: 0, max: 30, step: 0.5, unit: "px" },
    { key: "floaterOpacity", label: "floaters opacity", min: 0, max: 1, step: 0.01 },
  ]
}
const cupRows: Row[] = [
  { key: "coffeeBrightness", label: "coffee brightness", min: 0.8, max: 1.8, step: 0.05 },
  { key: "exposure", label: "exposure", min: 0.7, max: 1.6, step: 0.05 },
  { key: "iceReaction", label: "ice reaction", min: 0, max: 2.5, step: 0.1 },
  { key: "tiltStrength", label: "tilt strength", min: 0, max: 1.2, step: 0.05, note: "phones" },
]

function loadStored(): HeroTuning {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return heroTuningDefaults
    const parsed = JSON.parse(raw) as Partial<Record<Band, Record<string, unknown>>>
    // keep only bands/keys that still exist in the defaults
    const out = structuredClone(heroTuningDefaults) as unknown as Record<Band, Record<string, unknown>>
    for (const band of Object.keys(out) as Band[]) {
      const saved = parsed[band]
      if (!saved) continue
      for (const k of Object.keys(out[band])) if (k in saved) out[band][k] = saved[k]
    }
    return out as unknown as HeroTuning
  } catch {
    return heroTuningDefaults
  }
}

/** what the hero shows right now, for values left at null ("auto") */
function measureAuto(band: Band): { cupWidth: number; headlineSize: number } {
  const cup = document.querySelector<HTMLElement>(".hero-cup")
  const title = document.querySelector<HTMLElement>(".hero-title")
  const w = window.innerWidth
  const cupPx = cup?.offsetWidth ?? 0
  const fontPx = title ? parseFloat(getComputedStyle(title).fontSize) : 0
  return {
    cupWidth: isDesktop(band) ? Math.round(cupPx) : Math.round((cupPx / w) * 200) / 2,
    headlineSize: Math.round((fontPx / w) * 1000) / 10,
  }
}

const round = (v: number, step: number) => Number(v.toFixed((String(step).split(".")[1] ?? "").length))

const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb)
  return () => window.removeEventListener("resize", cb)
}
const getWidth = () => window.innerWidth

// rendered into <body>: inside the hero the cup box has a transform, which would pin a "fixed" panel to the cup
export default function TunePanel(props: { onCupChange: (cup: CupLook) => void }) {
  return createPortal(<Panel {...props} />, document.body)
}

function Panel({ onCupChange }: { onCupChange: (cup: CupLook) => void }) {
  const width = useSyncExternalStore(subscribeResize, getWidth, getWidth)
  const [values, setValues] = useState<HeroTuning>(loadStored)
  const band = bandAt(values, width)
  const look = values[band]
  const [open, setOpen] = useState(() => window.innerWidth >= 768) // phones start as the small pill
  const [copied, setCopied] = useState(false)
  // null = parked bottom-right; after a drag: the panel's top-left corner (the pill appears there too)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const drag = useRef<{ px: number; py: number; left: number; top: number } | null>(null)

  // layout → the same CSS production uses, in a <style> at the end of <body> so it wins over the defaults
  const css = heroTuningCss(values)
  useEffect(() => {
    const tag = document.createElement("style")
    tag.dataset.heroTune = ""
    document.body.append(tag)
    return () => tag.remove()
  }, [])
  useEffect(() => {
    const tag = document.querySelector<HTMLStyleElement>("style[data-hero-tune]")
    if (tag) tag.textContent = css
  }, [css])

  // save (nothing saved when everything is back to the defaults)
  useEffect(() => {
    const json = JSON.stringify(values)
    if (json === JSON.stringify(heroTuningDefaults)) localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, json)
  }, [values])

  // cup props → HeroCup, 400 ms after the last change (each change rebuilds the cup)
  const cupKey = JSON.stringify(heroCupLook(values, width))
  useEffect(() => {
    const id = setTimeout(() => onCupChange(JSON.parse(cupKey) as CupLook), 400)
    return () => clearTimeout(id)
  }, [cupKey, onCupChange])

  const set = <K extends keyof HeroLook>(key: K, v: HeroLook[K]) =>
    setValues((prev) => ({
      ...prev,
      // desktop sets remember the width they were tuned at, so what you see is exactly what you set
      [band]: { ...prev[band], [key]: v, ...(isDesktop(band) ? { screenWidth: window.innerWidth } : {}) },
    }))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(values, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      console.log("[tune] clipboard blocked — values:", JSON.stringify(values, null, 2))
    }
  }

  const reset = () => {
    localStorage.removeItem(STORAGE_KEY)
    setValues(heroTuningDefaults)
  }

  const onDragStart = (e: ReactPointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button")) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = (e.currentTarget.parentElement ?? e.currentTarget).getBoundingClientRect()
    drag.current = { px: e.clientX, py: e.clientY, left: box.left, top: box.top }
  }
  const onDragMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    // keep the title bar (and so the pill) on screen
    const left = Math.min(Math.max(d.left + e.clientX - d.px, 0), window.innerWidth - 80)
    const top = Math.min(Math.max(d.top + e.clientY - d.py, 0), window.innerHeight - 40)
    setPos({ left, top })
  }
  const onDragEnd = () => {
    drag.current = null
  }

  const frame = `fixed z-[1000] font-sans text-roast ${pos ? "" : "bottom-4 right-4"}`
  const shift = pos ? { left: pos.left, top: pos.top } : undefined

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${frame} rounded-full border-[1.5px] border-roast bg-cream px-4 py-1.5 text-[13px] font-bold shadow-md`}
        style={shift}
      >
        tune
      </button>
    )
  }

  const auto = measureAuto(band)
  const renderRow = (r: Row) => {
    const raw = look[r.key]
    const isAuto = raw == null
    const v = isAuto ? auto[r.key as "cupWidth" | "headlineSize"] : (raw as number)
    return (
      <label key={r.key} className="grid grid-cols-[92px_1fr_52px] items-center gap-2 py-[3px]">
        <span className="leading-tight">
          {r.label}
          {r.note && <span className="block text-[10px] opacity-60">{r.note}</span>}
        </span>
        <input
          type="range"
          min={r.min}
          max={r.max}
          step={r.step}
          value={v}
          onChange={(e) => set(r.key, round(Number(e.target.value), r.step))}
          className="w-full accent-roast"
        />
        <span className="text-right tabular-nums">
          {isAuto ? <span className="opacity-60">auto</span> : `${v}${r.unit ?? ""}`}
        </span>
      </label>
    )
  }

  const tunedAt = isDesktop(band) ? values[band as "laptop" | "bigScreen"].screenWidth : null

  return (
    <div
      role="dialog"
      aria-label="hero tuning (dev only)"
      className={`${frame} w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border-[1.5px] border-roast bg-cream text-[12px] shadow-xl`}
      style={shift}
    >
      <div
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        className="flex cursor-grab select-none items-center justify-between rounded-t-[14px] bg-roast px-3 py-2 text-cream active:cursor-grabbing"
      >
        <span className="text-[13px] font-bold">
          tune · {bandLabel[band]} · {width}px
        </span>
        <button type="button" onClick={() => setOpen(false)} className="cursor-pointer px-1 text-[13px] font-bold" aria-label="collapse">
          –
        </button>
      </div>

      <div className="max-h-[70vh] overflow-y-auto px-3 pb-3 pt-2 max-md:max-h-[50vh]">
        <p className="mb-1 text-[11px] leading-snug opacity-75">
          editing the <b>{bandLabel[band]}</b> values
          {tunedAt != null &&
            (tunedAt === width
              ? " (set at this width)"
              : ` (set at ${tunedAt}px — moving a slider re-sets them at ${width}px)`)}
        </p>

        <p className="mb-1 mt-2 text-[10px] font-bold uppercase tracking-[0.18em] opacity-60">layout</p>
        {layoutRows(band).map(renderRow)}

        <p className="mb-1 mt-3 text-[10px] font-bold uppercase tracking-[0.18em] opacity-60">cup (rebuilds after you let go)</p>
        {cupRows.map(renderRow)}
        <label className="flex items-center gap-2 py-1">
          <input type="checkbox" checked={look.autoReturn} onChange={(e) => set("autoReturn", e.target.checked)} className="accent-roast" />
          auto return (cup eases back upright)
        </label>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={copy}
            className="flex-1 cursor-pointer rounded-full bg-roast px-3 py-1.5 text-[12px] font-bold text-cream"
          >
            {copied ? "copied" : "copy values (all screens)"}
          </button>
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-full border-[1.5px] border-roast px-3 py-1.5 text-[12px] font-bold"
          >
            reset
          </button>
        </div>
      </div>
    </div>
  )
}
