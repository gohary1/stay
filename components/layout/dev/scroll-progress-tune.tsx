"use client"

/**
 * DEV ONLY — the "scroll progress" group in the shared tuning panel (?tune=progress).
 * ScrollProgress.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Values → components/layout/scroll-progress.ts (scrollProgressDefaults). Changes show live.
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { CheckRow, GroupButtons, SelectRow, SliderRow, mergeKnown, useStoredValues } from "@/components/dev/tune/controls"
import { progressFillColors, scrollProgressDefaults, type ProgressFill, type ScrollProgressTuning } from "../scroll-progress"

const STORAGE_KEY = "stay:scroll-progress-tuning"
const load = (saved: unknown) => mergeKnown(scrollProgressDefaults, saved)

/** adds the group when the URL asks for it (?tune or ?tune=progress); returns a function that removes it again */
export function registerScrollProgressTuning(apply: (t: ScrollProgressTuning) => void): () => void {
  if (!tuneGroupWanted("progress")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) apply(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "progress", title: "scroll progress", render: () => <ProgressGroup apply={apply} /> })
}

type NumKey = Exclude<keyof ScrollProgressTuning, "fill" | "showOnPhone">
const rows: { key: NumKey; label: string; note?: string; min: number; max: number; step: number; unit?: string }[] = [
  { key: "lineWidth", label: "line width", note: "desktop", min: 1, max: 6, step: 0.5, unit: "px" },
  { key: "height", label: "height", note: "% of screen", min: 15, max: 90, step: 1, unit: "%" },
  { key: "edge", label: "from edge", note: "desktop", min: 8, max: 80, step: 1, unit: "px" },
  { key: "trackOpacity", label: "track opacity", min: 0.05, max: 0.6, step: 0.01 },
  { key: "tickSize", label: "tick size", min: 4, max: 20, step: 0.5, unit: "px" },
  { key: "labelOffset", label: "label offset", min: 4, max: 40, step: 1, unit: "px" },
]

function ProgressGroup({ apply }: { apply: (t: ScrollProgressTuning) => void }) {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, scrollProgressDefaults, load)
  useEffect(() => apply(values), [apply, values])
  const set = <K extends keyof ScrollProgressTuning>(key: K, v: ScrollProgressTuning[K]) => setValues((prev) => ({ ...prev, [key]: v }))

  return (
    <>
      {rows.map((r) => (
        <SliderRow key={r.key} label={r.label} note={r.note} min={r.min} max={r.max} step={r.step} unit={r.unit} value={values[r.key]} onChange={(v) => set(r.key, v)} />
      ))}
      <SelectRow label="fill colour" value={values.fill} options={progressFillColors} onChange={(v: ProgressFill) => set("fill", v)} />
      <p className="text-[10px] leading-snug opacity-60">on dark bands the line always turns cream</p>
      <CheckRow label="show the thin line on phones" checked={values.showOnPhone} onChange={(v) => set("showOnPhone", v)} />
      <GroupButtons values={values} onReset={reset} />
    </>
  )
}
