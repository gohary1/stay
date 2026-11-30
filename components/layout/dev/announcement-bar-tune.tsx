"use client"

/**
 * DEV ONLY — the "announcement bar" group in the shared tuning panel (components/dev/tune).
 * AnnouncementBar.tsx loads this file only inside a NODE_ENV === "development" check when the URL
 * has ?tune, so none of it ships. Values → components/layout/announcement-bar.ts (announcementBarDefaults).
 * Changes show live (CSS variables on <html>); "show bar again" forgets a closed bar.
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { GroupButtons, SliderRow, mergeKnown, pillButton, useStoredValues } from "@/components/dev/tune/controls"
import {
  BAR_CLOSED_CLASS,
  BAR_CLOSED_KEY,
  announcementBarDefaults,
  barCssVars,
  type AnnouncementBarTuning,
} from "../announcement-bar"

const STORAGE_KEY = "stay:bar-tuning"

const apply = (t: AnnouncementBarTuning) => {
  for (const [k, v] of Object.entries(barCssVars(t))) document.documentElement.style.setProperty(k, v)
}
const load = (saved: unknown) => mergeKnown(announcementBarDefaults, saved)

export function registerAnnouncementBarTuning(): () => void {
  if (!tuneGroupWanted("bar")) return () => {}
  // saved values show straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) apply(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "bar", title: "announcement bar", render: () => <BarGroup /> })
}

type Key = keyof AnnouncementBarTuning
const rows: { key: Key; label: string; min: number; max: number; step: number; unit: string; note?: string }[] = [
  { key: "height", label: "bar height", note: "from 640px", min: 32, max: 72, step: 1, unit: "px" },
  { key: "heightPhone", label: "bar height", note: "phones", min: 32, max: 64, step: 1, unit: "px" },
  { key: "tickerSeconds", label: "ticker speed", note: "s per loop (/menu)", min: 10, max: 120, step: 1, unit: "s" },
  { key: "nudge", label: "arrow nudge", note: "on hover", min: 0, max: 20, step: 1, unit: "px" },
]

function BarGroup() {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, announcementBarDefaults, load)
  useEffect(() => apply(values), [values])

  const showAgain = () => {
    try {
      localStorage.removeItem(BAR_CLOSED_KEY)
    } catch {}
    document.documentElement.classList.remove(BAR_CLOSED_CLASS)
  }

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
      <GroupButtons values={values} onReset={reset}>
        <button type="button" onClick={showAgain} className={pillButton}>
          show bar again
        </button>
      </GroupButtons>
    </div>
  )
}
