"use client"

/**
 * DEV ONLY — the hero's groups in the shared tuning panel (components/dev/tune).
 * HeroCup.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships.
 *
 *   hero      layout + cup look, per screen size  → components/home/hero-tuning.ts
 *   entrance  the cup's entrance flight           → components/home/cup-entrance.ts
 */

import { useEffect, useState, useSyncExternalStore } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { CheckRow, GroupButtons, SelectRow, SliderRow, SubHeading, mergeKnown, pillButton, useStoredValues } from "@/components/dev/tune/controls"
import { easingNames } from "@/lib/easing"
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
import {
  autoPeakScale,
  autoStartOffset,
  cupEntranceDefaults,
  entranceBandAt,
  type CupEntrance,
  type CupEntranceTuning,
  type EntranceBand,
  type EntranceEasing,
} from "../cup-entrance"

/** what HeroCup hands over so the groups can drive it */
export type HeroTuneApi = {
  setCupLook: (look: CupLook) => void
  setEntrance: (values: CupEntranceTuning) => void
  setSlowMotion: (on: boolean) => void
  replay: () => void
}

/** adds the wanted hero groups to the panel; returns a function that removes them again */
export function registerHeroTuning(api: HeroTuneApi): () => void {
  const offs: (() => void)[] = []
  if (tuneGroupWanted("hero")) {
    offs.push(registerTuneGroup({ id: "hero", title: "hero", render: () => <HeroGroup api={api} /> }))
  }
  if (tuneGroupWanted("entrance")) {
    // saved values apply to the very first entrance too, even before the group is opened
    try {
      const raw = localStorage.getItem(ENTRANCE_KEY)
      if (raw) api.setEntrance(loadEntrance(JSON.parse(raw)))
    } catch {}
    offs.push(registerTuneGroup({ id: "entrance", title: "cup entrance", render: () => <EntranceGroup api={api} /> }))
  }
  return () => offs.forEach((off) => off())
}

const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb)
  return () => window.removeEventListener("resize", cb)
}
const getWidth = () => window.innerWidth

/* ------------------------------------------------------------------ hero (layout + cup look) */

const bandLabel: Record<Band, string> = { phone: "phone", tablet: "tablet", laptop: "laptop", bigScreen: "big screen" }
const isDesktop = (b: Band) => b === "laptop" || b === "bigScreen"
type HeroNumKey = { [K in keyof HeroLook]: HeroLook[K] extends boolean ? never : K }[keyof HeroLook]
type Row = { key: HeroNumKey; label: string; min: number; max: number; step: number; unit?: string; note?: string }

function layoutRows(band: Band): Row[] {
  return [
    isDesktop(band)
      ? { key: "cupWidth", label: "cup size", min: 200, max: 700, step: 1, unit: "px" }
      : band === "phone"
        ? { key: "cupWidth", label: "cup size", min: 30, max: 95, step: 0.5, unit: "vw", note: "% of width" }
        : { key: "cupWidth", label: "cup size", min: 15, max: 55, step: 0.5, unit: "vw", note: "% of width" },
    { key: "cupOffsetY", label: "cup up/down", min: -120, max: 120, step: 1, unit: "px" },
    band === "phone"
      ? { key: "headlineSize", label: "headline size", min: 8, max: 25, step: 0.1, unit: "vw" }
      : { key: "headlineSize", label: "headline size", min: 6, max: 16, step: 0.1, unit: "vw" },
    { key: "headlineOffsetY", label: "headline up/down", min: -200, max: 200, step: 1, unit: "px" },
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

const loadHero = (saved: unknown): HeroTuning => {
  const s = (saved ?? {}) as Partial<Record<Band, unknown>>
  return {
    phone: mergeKnown(heroTuningDefaults.phone, s.phone),
    tablet: mergeKnown(heroTuningDefaults.tablet, s.tablet),
    laptop: mergeKnown(heroTuningDefaults.laptop, s.laptop),
    bigScreen: mergeKnown(heroTuningDefaults.bigScreen, s.bigScreen),
  }
}

/** what the hero shows right now, for values left at null ("auto") */
function measureAuto(band: Band) {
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

function HeroGroup({ api }: { api: HeroTuneApi }) {
  const width = useSyncExternalStore(subscribeResize, getWidth, getWidth)
  const [values, setValues, reset] = useStoredValues("stay:hero-tuning-v2", heroTuningDefaults, loadHero)
  const band = bandAt(values, width)
  const look = values[band]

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

  // cup look → HeroCup, 400 ms after the last change (each change rebuilds the cup)
  const cupKey = JSON.stringify(heroCupLook(values, width))
  useEffect(() => {
    const id = setTimeout(() => api.setCupLook(JSON.parse(cupKey) as CupLook), 400)
    return () => clearTimeout(id)
  }, [cupKey, api])

  const set = <K extends keyof HeroLook>(key: K, v: HeroLook[K]) =>
    setValues((prev) => ({
      ...prev,
      // desktop sets remember the width they were tuned at, so what you see is exactly what you set
      [band]: { ...prev[band], [key]: v, ...(isDesktop(band) ? { screenWidth: window.innerWidth } : {}) },
    }))

  const auto = measureAuto(band)
  const row = (r: Row) => (
    <SliderRow
      key={r.key}
      label={r.label}
      note={r.note}
      min={r.min}
      max={r.max}
      step={r.step}
      unit={r.unit}
      value={look[r.key]}
      autoValue={auto[r.key as "cupWidth" | "headlineSize"]}
      onChange={(v) => set(r.key, v)}
    />
  )
  const tunedAt = isDesktop(band) ? values[band as "laptop" | "bigScreen"].screenWidth : null

  return (
    <>
      <p className="mb-1 text-[11px] leading-snug opacity-75">
        editing the <b>{bandLabel[band]}</b> values
        {tunedAt != null &&
          (tunedAt === width ? " (set at this width)" : ` (set at ${tunedAt}px — moving a slider re-sets them at ${width}px)`)}
      </p>
      <SubHeading>layout</SubHeading>
      {layoutRows(band).map(row)}
      <SubHeading>cup (rebuilds after you let go)</SubHeading>
      {cupRows.map(row)}
      <CheckRow label="auto return (cup eases back upright)" checked={look.autoReturn} onChange={(v) => set("autoReturn", v)} />
      <GroupButtons values={values} onReset={reset} />
    </>
  )
}

/* ------------------------------------------------------------------ cup entrance */

const easingOptions: readonly EntranceEasing[] = ["original flight", ...easingNames]
const ENTRANCE_KEY = "stay:cup-entrance-v2"
const entranceBandLabel: Record<EntranceBand, string> = { phone: "phone", tablet: "tablet", laptop: "laptop", bigScreen: "big screen" }
const isDesktopEntrance = (b: EntranceBand) => b === "laptop" || b === "bigScreen"
function loadEntrance(saved: unknown): CupEntranceTuning {
  const s = (saved ?? {}) as Partial<Record<EntranceBand, unknown>>
  return {
    phone: mergeKnown(cupEntranceDefaults.phone, s.phone),
    tablet: mergeKnown(cupEntranceDefaults.tablet, s.tablet),
    laptop: mergeKnown(cupEntranceDefaults.laptop, s.laptop),
    bigScreen: mergeKnown(cupEntranceDefaults.bigScreen, s.bigScreen),
  }
}

function EntranceGroup({ api }: { api: HeroTuneApi }) {
  const width = useSyncExternalStore(subscribeResize, getWidth, getWidth)
  const [values, setValues, reset] = useStoredValues(ENTRANCE_KEY, cupEntranceDefaults, loadEntrance)
  const band = entranceBandAt(values, width)
  const look = values[band]
  const [slow, setSlow] = useState(false)

  // HeroCup reads these when the entrance (re)plays
  useEffect(() => api.setEntrance(values), [api, values])
  useEffect(() => api.setSlowMotion(slow), [api, slow])

  const set = <K extends keyof CupEntrance>(key: K, v: CupEntrance[K]) =>
    setValues((prev) => ({
      ...prev,
      // desktop sets remember the width they were tuned at, so what plays here is exactly what you set
      [band]: { ...prev[band], [key]: v, ...(isDesktopEntrance(band) ? { screenWidth: window.innerWidth } : {}) },
    }))
  const tunedAt = isDesktopEntrance(band) ? values[band as "laptop" | "bigScreen"].screenWidth : null

  // where the "auto" sliders sit (what the original flight does on this screen)
  const box = document.querySelector<HTMLElement>(".hero-cup__canvas")
  const autoOffset = box ? autoStartOffset(box, look.startScale) : 50
  const autoPeak = box ? Math.round(autoPeakScale(box.offsetHeight) * 100) / 100 : 1.3

  return (
    <>
      <p className="mb-1 text-[11px] leading-snug opacity-75">
        editing the <b>{entranceBandLabel[band]}</b> entrance
        {tunedAt != null &&
          (tunedAt === width ? " (set at this width)" : ` (set at ${tunedAt}px — moving a slider re-sets it at ${width}px)`)}
      </p>
      <SubHeading>start</SubHeading>
      <SliderRow label="start position" note="below final spot" min={0} max={100} step={1} unit="vh" value={look.startOffset} autoValue={autoOffset} onChange={(v) => set("startOffset", v)} />
      <SliderRow label="start scale" min={0.1} max={1} step={0.05} value={look.startScale} onChange={(v) => set("startScale", v)} />
      <SliderRow label="peak size" note="grows while low · 1 = off" min={1} max={1.6} step={0.05} value={look.peakScale} autoValue={autoPeak} onChange={(v) => set("peakScale", v)} />
      <SliderRow label="start rotation" min={-45} max={45} step={1} unit="°" value={look.startRotation} onChange={(v) => set("startRotation", v)} />
      <SliderRow label="start opacity" min={0} max={1} step={0.05} value={look.startOpacity} onChange={(v) => set("startOpacity", v)} />

      <SubHeading>timing</SubHeading>
      <SliderRow label="duration" min={0.3} max={2.5} step={0.05} unit="s" value={look.duration} onChange={(v) => set("duration", v)} />
      <SliderRow label="delay" note="after the preloader" min={0} max={1.5} step={0.05} unit="s" value={look.delay} onChange={(v) => set("delay", v)} />
      <SelectRow label="easing" value={look.easing} options={easingOptions} onChange={(v) => set("easing", v)} />
      <SliderRow label="fade duration" min={0.1} max={1} step={0.02} unit="s" value={look.fadeDuration} onChange={(v) => set("fadeDuration", v)} />

      <SubHeading>landing</SubHeading>
      <SliderRow label="overshoot" min={0} max={15} step={0.5} unit="%" value={look.overshoot} onChange={(v) => set("overshoot", v)} />
      <SliderRow label="landing squash" min={0} max={12} step={0.5} unit="%" value={look.squash} onChange={(v) => set("squash", v)} />
      <CheckRow label="lock dragging until landed" checked={look.lockDrag} onChange={(v) => set("lockDrag", v)} />

      <GroupButtons values={values} onReset={reset}>
        <button type="button" onClick={() => api.replay()} className={`${pillButton} bg-roast text-cream`}>
          ▶ replay
        </button>
        <button type="button" onClick={() => setSlow((s) => !s)} aria-pressed={slow} className={`${pillButton} ${slow ? "bg-roast text-cream" : ""}`}>
          slow motion{slow ? " · 0.25×" : ""}
        </button>
      </GroupButtons>
    </>
  )
}
