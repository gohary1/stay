"use client"

/**
 * DEV ONLY — the "thought bubble" group in the shared tuning panel (?tune=bubble): how the "one more? we won't
 * tell." bubble pops in after the cup's entrance, floats, and pops away while the cup is dragged.
 * HeroCup.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Values → components/home/hero-bubble.ts (heroBubbleDefaults).
 * Its place / size / tilt are in the "cup nudge" group (?tune=nudge). "▶ replay" plays it again now;
 * float changes show at once.
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { CheckRow, GroupButtons, SliderRow, SubHeading, mergeKnown, pillButton, useStoredValues } from "@/components/dev/tune/controls"
import { heroBubbleDefaults, type HeroBubble } from "../hero-bubble"

export type BubbleTuneApi = { set: (t: HeroBubble) => void; replay: () => void }

const STORAGE_KEY = "stay:hero-bubble-tuning"
const load = (saved: unknown) => mergeKnown(heroBubbleDefaults, saved)

/** adds the group when the URL asks for it (?tune or ?tune=bubble); returns a function that removes it again */
export function registerBubbleTuning(api: BubbleTuneApi): () => void {
  if (!tuneGroupWanted("bubble")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) api.set(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "bubble", title: "thought bubble", render: () => <BubbleGroup api={api} /> })
}

type NumKey = Exclude<keyof HeroBubble, "exitOnDrag">
type Row = { key: NumKey; label: string; note?: string; min: number; max: number; step: number; unit?: string }
const start: Row[] = [
  { key: "startDelay", label: "start delay", note: "after the cup lands", min: 0, max: 2000, step: 10, unit: "ms" },
  { key: "stillDelay", label: "start delay", note: "still-only devices", min: 0, max: 2000, step: 10, unit: "ms" },
]
const pop: Row[] = [
  { key: "overshoot", label: "overshoot", note: "circles + bubble", min: 1, max: 1.5, step: 0.01, unit: "×" },
  { key: "smallDuration", label: "small circle", note: "duration", min: 100, max: 1200, step: 10, unit: "ms" },
  { key: "middleDuration", label: "middle circle", note: "duration", min: 100, max: 1200, step: 10, unit: "ms" },
  { key: "bigDuration", label: "big bubble", note: "duration", min: 100, max: 1200, step: 10, unit: "ms" },
  { key: "middleStart", label: "middle circle starts", note: "after the small", min: 0, max: 800, step: 10, unit: "ms" },
  { key: "bigStart", label: "big bubble starts", note: "after the small", min: 0, max: 1200, step: 10, unit: "ms" },
]
const words: Row[] = [
  { key: "wordStart", label: "first word", note: "after the small circle", min: 0, max: 2000, step: 10, unit: "ms" },
  { key: "wordStagger", label: "stagger", note: "between words", min: 0, max: 400, step: 5, unit: "ms" },
  { key: "wordDuration", label: "duration", min: 100, max: 1200, step: 10, unit: "ms" },
  { key: "wordFrom", label: "start size", min: 0, max: 1, step: 0.05, unit: "×" },
  { key: "wordOvershoot", label: "overshoot", min: 1, max: 1.5, step: 0.01, unit: "×" },
]
const idle: Row[] = [
  { key: "floatDistance", label: "float distance", note: "0 = still", min: 0, max: 16, step: 0.5, unit: "px" },
  { key: "floatDuration", label: "float speed", note: "one way", min: 400, max: 5000, step: 50, unit: "ms" },
]
const exit: Row[] = [
  { key: "exitDuration", label: "duration", note: "each piece", min: 100, max: 1000, step: 10, unit: "ms" },
  { key: "exitStagger", label: "stagger", note: "between pieces", min: 0, max: 400, step: 5, unit: "ms" },
  { key: "exitOvershoot", label: "swell", note: "before shrinking", min: 1, max: 1.5, step: 0.01, unit: "×" },
  { key: "returnMax", label: "back within", note: "after letting go", min: 200, max: 4000, step: 50, unit: "ms" },
]

function BubbleGroup({ api }: { api: BubbleTuneApi }) {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, heroBubbleDefaults, load)
  useEffect(() => api.set(values), [api, values])
  const set = <K extends keyof HeroBubble>(key: K, v: HeroBubble[K]) => setValues((prev) => ({ ...prev, [key]: v }))
  const row = (r: Row) => (
    <SliderRow key={r.key} label={r.label} note={r.note} min={r.min} max={r.max} step={r.step} unit={r.unit} value={values[r.key]} onChange={(v) => set(r.key, v)} />
  )
  return (
    <>
      <SubHeading>start</SubHeading>
      {start.map(row)}
      <SubHeading>pop in</SubHeading>
      {pop.map(row)}
      <SubHeading>words</SubHeading>
      {words.map(row)}
      <SubHeading>idle</SubHeading>
      {idle.map(row)}
      <SubHeading>exit</SubHeading>
      <CheckRow label="pop away while dragged" checked={values.exitOnDrag} onChange={(v) => set("exitOnDrag", v)} />
      {exit.map(row)}
      <GroupButtons values={values} onReset={reset}>
        <button type="button" onClick={() => api.replay()} className={`${pillButton} bg-roast text-cream`}>
          ▶ replay
        </button>
      </GroupButtons>
    </>
  )
}
