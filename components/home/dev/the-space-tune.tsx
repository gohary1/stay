"use client"

/**
 * DEV ONLY — the "the space" group in the shared tuning panel (components/dev/tune).
 * TheSpace.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Values → components/home/the-space.ts (spaceDefaults). Changes show live.
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { GroupButtons, SelectRow, SliderRow, mergeKnown, useStoredValues } from "@/components/dev/tune/controls"
import { spaceDefaults, spaceEasingNames, type SpaceEasing, type SpaceTuning } from "../the-space"

const STORAGE_KEY = "stay:space-tuning"
const load = (saved: unknown) => mergeKnown(spaceDefaults, saved)

export function registerSpaceTuning(apply: (t: SpaceTuning) => void): () => void {
  if (!tuneGroupWanted("space")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) apply(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "space", title: "the space", render: () => <SpaceGroup apply={apply} /> })
}

type NumKey = Exclude<keyof SpaceTuning, "easing">
const rows: { key: NumKey; label: string; note?: string; min: number; max: number; step: number; unit?: string }[] = [
  { key: "length", label: "scroll length", note: "from 768px", min: 60, max: 400, step: 10, unit: "vh" },
  { key: "lengthPhone", label: "scroll length", note: "phones", min: 60, max: 400, step: 10, unit: "vh" },
  { key: "gap", label: "gap", note: "between photos", min: 0, max: 80, step: 1, unit: "px" },
  { key: "heightScale", label: "photo height", note: "scale", min: 0.5, max: 1.5, step: 0.05, unit: "×" },
  { key: "followPhone", label: "glide", note: "touch screens, 0 = off", min: 0, max: 40, step: 1 },
]

function SpaceGroup({ apply }: { apply: (t: SpaceTuning) => void }) {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, spaceDefaults, load)
  useEffect(() => apply(values), [apply, values])

  return (
    <div>
      {rows.map((r) => (
        <SliderRow
          key={r.key}
          label={r.label}
          note={r.note}
          min={r.min}
          max={r.max}
          step={r.step}
          unit={r.unit}
          value={values[r.key]}
          onChange={(v) => setValues((s) => ({ ...s, [r.key]: v }))}
        />
      ))}
      <SelectRow<SpaceEasing>
        label="easing"
        value={values.easing}
        options={spaceEasingNames}
        onChange={(v) => setValues((s) => ({ ...s, easing: v }))}
      />
      <GroupButtons values={values} onReset={reset} />
    </div>
  )
}
