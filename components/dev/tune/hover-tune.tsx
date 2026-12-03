"use client"

/**
 * DEV ONLY — the "hover" group in the shared tuning panel (?tune=hover): letter wave, coffee fill, magnetic
 * buttons, press squash and chip pour. Changes apply at once (CSS variables on <html>).
 * Values → components/ui/hover-tuning.ts (hoverDefaults).
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "./registry"
import { GroupButtons, SliderRow, SubHeading, mergeKnown, useStoredValues } from "./controls"
import { hoverCssVars, hoverDefaults, type HoverTuning } from "@/components/ui/hover-tuning"

const STORAGE_KEY = "stay:hover-tuning"
const load = (saved: unknown) => mergeKnown(hoverDefaults, saved)

const apply = (t: HoverTuning) => {
  for (const [k, v] of Object.entries(hoverCssVars(t))) document.documentElement.style.setProperty(k, v)
}

export function registerHoverTuning(): () => void {
  if (!tuneGroupWanted("hover")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) apply(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "hover", title: "hover system", render: () => <HoverGroup /> })
}

type Row = { key: keyof HoverTuning; label: string; note?: string; min: number; max: number; step: number; unit?: string }
const groups: [string, Row[]][] = [
  [
    "letter wave (nav links)",
    [
      { key: "waveHeight", label: "height", min: 0, max: 16, step: 0.5, unit: "px" },
      { key: "waveDelay", label: "letter delay", min: 0, max: 80, step: 1, unit: "ms" },
      { key: "waveDuration", label: "letter duration", min: 100, max: 800, step: 10, unit: "ms" },
    ],
  ],
  [
    "coffee fill (buttons)",
    [
      { key: "fillDuration", label: "duration", min: 150, max: 1200, step: 10, unit: "ms" },
      { key: "fillCurve", label: "curve depth", note: "liquid top", min: 0, max: 40, step: 1, unit: "px" },
    ],
  ],
  [
    "magnetic (desktop)",
    [
      { key: "magnetX", label: "strength x", min: 0, max: 0.8, step: 0.01 },
      { key: "magnetY", label: "strength y", min: 0, max: 0.8, step: 0.01 },
      { key: "magnetMax", label: "max distance", min: 0, max: 24, step: 1, unit: "px" },
    ],
  ],
  ["press squash (all devices)", [{ key: "pressScale", label: "pressed size", min: 0.85, max: 1, step: 0.005, unit: "×" }]],
  ["chip pour", [{ key: "chipDuration", label: "duration", min: 100, max: 900, step: 10, unit: "ms" }]],
]

function HoverGroup() {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, hoverDefaults, load)
  useEffect(() => apply(values), [values])
  return (
    <>
      {groups.map(([title, rows]) => (
        <div key={title}>
          <SubHeading>{title}</SubHeading>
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
              onChange={(v) => setValues((prev) => ({ ...prev, [r.key]: v }))}
            />
          ))}
        </div>
      ))}
      <GroupButtons values={values} onReset={reset} />
    </>
  )
}
