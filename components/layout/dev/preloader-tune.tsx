"use client"

/**
 * DEV ONLY — the "preloader" group in the shared tuning panel (components/dev/tune).
 * PreloaderDevTune.tsx loads this file only inside a NODE_ENV === "development" check when the URL
 * has ?tune, so none of it ships. Values → components/layout/preloader-timing.ts (preloaderDefaults).
 *
 * ▶ replay re-runs the real engine on the real overlay, with fake loading time and optional slow motion.
 * A refresh with ?tune also plays the tuned values (the engine reads them from localStorage in dev).
 */

import { useEffect, useState } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { CheckRow, GroupButtons, SelectRow, SliderRow, SubHeading, mergeKnown, pillButton, useStoredValues } from "@/components/dev/tune/controls"
import { easingNames } from "@/lib/easing"
import { preloaderEngine } from "../preloader-engine"
import {
  PRELOADER_DEV_KEY,
  PRELOADER_ID,
  preloaderDefaults,
  preloaderOptions,
  type PreloaderEasing,
  type PreloaderTiming,
} from "../preloader-timing"

const STORAGE_KEY = "stay:preloader-tuning"
const BUDGET = 3 // the preloader must always be gone within 3 s

export function registerPreloaderTuning(): () => void {
  if (!tuneGroupWanted("preloader")) return () => {}
  return registerTuneGroup({ id: "preloader", title: "preloader", render: () => <PreloaderGroup /> })
}

const easingOptions: readonly PreloaderEasing[] = ["original", ...easingNames]
const loads = { "fast (0.4 s)": 400, "normal (1.5 s)": 1500, "slow (6 s)": 6000 } as const
type LoadName = keyof typeof loads
const loadNames = Object.keys(loads) as LoadName[]
type Visit = "first visit" | "repeat visit"
const visits: readonly Visit[] = ["first visit", "repeat visit"]

type Reading = { secs: number; fast: boolean; slow: number; source: "page load" | "replay" }

/** the time of the preloader that ran when the page loaded (from the engine's performance marks) */
function pageLoadReading(): Reading | null {
  const start = performance.getEntriesByName("stay:preloader-start")[0]
  const end = performance.getEntriesByName("stay:preloader-end")[0]
  if (!start || !end) return null
  const fast = document.documentElement.classList.contains("preloader-fast")
  return { secs: (end.startTime - start.startTime) / 1000, fast, slow: 1, source: "page load" }
}

/** plays the whole preloader again on the real overlay */
function replay(values: PreloaderTiming, load: LoadName, slow: boolean, visit: Visit) {
  const pre = document.getElementById(PRELOADER_ID)
  if (!pre) return
  const d = document.documentElement
  pre.classList.remove("is-done", "is-waiting")
  // drop everything from the last run, including the CSS 4 s failsafe fade (it restarts when the overlay reappears)
  for (const a of pre.getAnimations({ subtree: true })) a.cancel()
  d.classList.add("preloader-on")
  d.classList.toggle("preloader-fast", visit === "repeat visit")
  preloaderEngine(preloaderOptions(values, { load: loads[load], slow: slow ? 4 : 1 }))
}

function PreloaderGroup() {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, preloaderDefaults, (saved) => mergeKnown(preloaderDefaults, saved))
  const [load, setLoad] = useState<LoadName>("normal (1.5 s)")
  const [visit, setVisit] = useState<Visit>(() =>
    document.documentElement.classList.contains("preloader-fast") ? "repeat visit" : "first visit",
  )
  const [slow, setSlow] = useState(false)
  const [running, setRunning] = useState(false)
  const [reading, setReading] = useState<Reading | null>(pageLoadReading)

  // a refresh with ?tune plays these too: the engine picks them up from localStorage (dev only)
  useEffect(() => {
    const json = JSON.stringify(values)
    if (json === JSON.stringify(preloaderDefaults)) localStorage.removeItem(PRELOADER_DEV_KEY)
    else {
      const { minShow, readyCap, fast, m } = preloaderOptions(values)
      localStorage.setItem(PRELOADER_DEV_KEY, JSON.stringify({ minShow, readyCap, fast, m }))
    }
  }, [values])

  // the engine announces when the site is fully visible
  useEffect(() => {
    const onEnd = (e: Event) => {
      const { secs, fast, slow: s, replay } = (e as CustomEvent<{ secs: number; fast: boolean; slow: number; replay: boolean }>).detail
      setReading({ secs, fast, slow: s, source: replay ? "replay" : "page load" })
      setRunning(false)
    }
    addEventListener("stay:preloader-end", onEnd)
    return () => removeEventListener("stay:preloader-end", onEnd)
  }, [])

  const set = <K extends keyof PreloaderTiming>(key: K, v: PreloaderTiming[K]) => setValues((prev) => ({ ...prev, [key]: v }))
  const row = (key: keyof PreloaderTiming, label: string, min: number, max: number, step: number, unit?: string, note?: string) => (
    <SliderRow
      key={key}
      label={label}
      note={note}
      min={min}
      max={max}
      step={step}
      unit={unit}
      value={values[key] as number}
      onChange={(v) => set(key, v as never)}
    />
  )

  const play = () => {
    setRunning(true)
    replay(values, load, slow, visit)
  }

  // the 3 s rule is about normal speed, so slow motion is divided back
  const normalSecs = reading ? reading.secs / reading.slow : 0
  const over = reading != null && normalSecs > BUDGET

  return (
    <>
      <p className={`mb-1 rounded-md px-2 py-1 text-[12px] font-bold tabular-nums ${over ? "bg-red-700 text-cream" : "bg-oat"}`} aria-live="polite">
        {reading ? (
          <>
            site visible at {normalSecs.toFixed(2)} s{over ? " — over 3 s!" : ""}
            <span className="block text-[10px] font-normal opacity-75">
              {reading.source}, {reading.fast ? "repeat visit" : "first visit"}
              {reading.slow > 1 ? ` · took ${reading.secs.toFixed(2)} s in slow motion` : ""}
            </span>
          </>
        ) : running ? (
          "playing…"
        ) : (
          "press ▶ replay to time it"
        )}
      </p>

      <SubHeading>letters arriving</SubHeading>
      {row("letterDrop", "letter drop", 0.2, 1, 0.02, "s")}
      {row("letterStagger", "letter stagger", 0, 0.3, 0.01, "s")}
      {row("dropDistance", "drop distance", 30, 150, 1, "%", "of letter height")}
      {row("letterSquash", "landing squash", 0, 25, 0.5, "%")}
      <SelectRow label="drop easing" value={values.letterEasing} options={easingOptions} onChange={(v) => set("letterEasing", v)} />

      <SubHeading>waiting hops</SubHeading>
      {row("hopHeight", "hop height", 0, 30, 0.5, "%", "of letter height")}
      {row("hopSpeed", "hop speed", 0.6, 2, 0.05, "s", "one cycle")}
      {row("hopStagger", "hop stagger", 0, 0.3, 0.01, "s")}

      <SubHeading>the dot and the exit</SubHeading>
      {row("dotDropHeight", "dot drop height", 100, 400, 5, "%", "of letter height")}
      {row("dotBounces", "dot bounces", 0, 2, 1)}
      {row("dotDuration", "dot duration", 0.25, 0.9, 0.01, "s")}
      {row("wordSquish", "word squish", 0, 15, 0.5, "%")}
      {row("curtainDuration", "curtain duration", 0.3, 1.2, 0.05, "s")}
      {row("curtainDepth", "curtain curve", 0, 25, 0.5, "vh", "depth")}
      <SelectRow label="curtain easing" value={values.curtainEasing} options={easingOptions} onChange={(v) => set("curtainEasing", v)} />

      <SubHeading>timing rules</SubHeading>
      {row("minShow", "MIN_SHOW", 0.6, 2, 0.05, "s", "never shorter")}
      {row("readyCap", "READY_CAP", 1, 2.5, 0.05, "s", "stop waiting")}
      {row("quoteDelay", "quote fade-in", 0, 1.5, 0.05, "s", "delay")}

      <SubHeading>repeat visits (quicker)</SubHeading>
      {row("fastSpeed", "speed", 0.3, 1, 0.05, "×", "of the time")}
      {row("fastMinShow", "MIN_SHOW", 0.3, 2, 0.05, "s")}
      {row("fastReadyCap", "READY_CAP", 0.5, 2.5, 0.05, "s")}

      <SubHeading>replay</SubHeading>
      <SelectRow label="simulate load" value={load} options={loadNames} onChange={setLoad} />
      <SelectRow label="play as" value={visit} options={visits} onChange={setVisit} />
      <CheckRow label="slow motion (0.25×)" checked={slow} onChange={setSlow} />

      <GroupButtons values={values} onReset={reset}>
        <button type="button" onClick={play} disabled={running} className={`${pillButton} bg-roast text-cream disabled:opacity-50`}>
          {running ? "playing…" : "▶ replay"}
        </button>
      </GroupButtons>
    </>
  )
}
