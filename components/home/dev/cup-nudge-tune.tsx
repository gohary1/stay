"use client"

/**
 * DEV ONLY — the "cup nudge" group in the shared tuning panel (?tune=nudge): the idle nudge, its ↻ arrow,
 * the "drag to turn me." caption under the cup, and the "one more? we won't tell." sticker beside it.
 * HeroCup.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Values → components/home/cup-nudge.ts (cupNudgeDefaults).
 * Arrow changes show at once; timing / angle / ease apply from the next nudge ("▶ nudge again" starts over now,
 * and also forgets that you dragged the cup on this visit).
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { GroupButtons, SelectRow, SliderRow, SubHeading, mergeKnown, pillButton, useStoredValues } from "@/components/dev/tune/controls"
import { cupNudgeDefaults, nudgeEasingNames, type CupNudge } from "../cup-nudge"
import type { SpaceEasing } from "../the-space"

export type NudgeTuneApi = { set: (t: CupNudge) => void; replay: () => void }

const STORAGE_KEY = "stay:cup-nudge-tuning"
const load = (saved: unknown) => mergeKnown(cupNudgeDefaults, saved)

/** adds the group when the URL asks for it (?tune or ?tune=nudge); returns a function that removes it again */
export function registerNudgeTuning(api: NudgeTuneApi): () => void {
  if (!tuneGroupWanted("nudge")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) api.set(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "nudge", title: "cup nudge, caption + sticker", render: () => <NudgeGroup api={api} /> })
}

type NumKey = Exclude<keyof CupNudge, "easing">
type Row = { key: NumKey; label: string; note?: string; min: number; max: number; step: number; unit?: string }
const timing: Row[] = [
  { key: "delay", label: "first nudge", note: "after the cup appears", min: 0.5, max: 8, step: 0.1, unit: "s" },
  { key: "angle", label: "angle", note: "to the left", min: 2, max: 35, step: 0.5, unit: "°" },
  { key: "duration", label: "duration", note: "out and back", min: 0.4, max: 3, step: 0.05, unit: "s" },
  { key: "repeats", label: "repeats", note: "after the first", min: 0, max: 5, step: 1 },
  { key: "gap", label: "gap", note: "between nudges", min: 2, max: 15, step: 0.5, unit: "s" },
]
const afterDrag: Row[] = [
  { key: "returnDelay", label: "cup holds", note: "its tilt after let go", min: 0, max: 2, step: 0.05, unit: "s" },
  { key: "returnSpeed", label: "return speed", note: "2.2 = old slow", min: 1, max: 10, step: 0.1 },
  { key: "afterDrag", label: "nudge after", note: "the cup is upright", min: 0, max: 3, step: 0.05, unit: "s" },
]
const arrow: Row[] = [
  { key: "arrowSize", label: "size", min: 16, max: 80, step: 1, unit: "px" },
  { key: "arrowX", label: "left/right", note: "% of cup box", min: -120, max: 120, step: 1, unit: "%" },
  { key: "arrowY", label: "up/down", note: "% of cup box", min: -60, max: 60, step: 1, unit: "%" },
  { key: "arrowOpacity", label: "opacity", min: 0.1, max: 1, step: 0.05 },
]
const caption: Row[] = [
  { key: "captionX", label: "left/right", min: -200, max: 200, step: 1, unit: "px" },
  { key: "captionY", label: "up/down", min: -200, max: 200, step: 1, unit: "px" },
  { key: "captionSize", label: "text size", min: 10, max: 24, step: 0.5, unit: "px" },
  { key: "captionOpacity", label: "opacity", min: 0.1, max: 1, step: 0.05 },
]
const sticker: Row[] = [
  { key: "stickerX", label: "left/right", note: "from its place", min: -300, max: 300, step: 1, unit: "px" },
  { key: "stickerY", label: "up/down", note: "from its place", min: -300, max: 300, step: 1, unit: "px" },
  { key: "stickerScale", label: "size", min: 0.5, max: 1.8, step: 0.05, unit: "×" },
  { key: "stickerTilt", label: "tilt", min: -25, max: 25, step: 0.5, unit: "°" },
  { key: "stickerOpacity", label: "opacity", min: 0.1, max: 1, step: 0.05 },
]

function NudgeGroup({ api }: { api: NudgeTuneApi }) {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, cupNudgeDefaults, load)
  useEffect(() => api.set(values), [api, values])
  const set = <K extends keyof CupNudge>(key: K, v: CupNudge[K]) => setValues((prev) => ({ ...prev, [key]: v }))
  const row = (r: Row) => (
    <SliderRow key={r.key} label={r.label} note={r.note} min={r.min} max={r.max} step={r.step} unit={r.unit} value={values[r.key]} onChange={(v) => set(r.key, v)} />
  )
  return (
    <>
      <SubHeading>nudge</SubHeading>
      {timing.slice(0, 3).map(row)}
      <SelectRow label="ease" value={values.easing} options={nudgeEasingNames} onChange={(v: SpaceEasing) => set("easing", v)} />
      {timing.slice(3).map(row)}
      <SubHeading>after a drag</SubHeading>
      {afterDrag.map(row)}
      <SubHeading>↻ arrow</SubHeading>
      {arrow.map(row)}
      <SubHeading>“drag to turn me.” caption</SubHeading>
      {caption.map(row)}
      <SubHeading>“one more? we won’t tell.” sticker</SubHeading>
      {sticker.map(row)}
      <GroupButtons values={values} onReset={reset}>
        <button type="button" onClick={() => api.replay()} className={`${pillButton} bg-roast text-cream`}>
          ▶ nudge again
        </button>
      </GroupButtons>
    </>
  )
}
