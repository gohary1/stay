"use client"

/**
 * DEV ONLY — the "house drawing" group in the shared tuning panel (/?tune=line).
 * HouseDrawing.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Values → components/home/house-drawing.ts (houseSets). Changes show live.
 * It edits the set for the screen you're on (phone / laptop / desktop, shown at the top): resize the
 * window to tune another one. "copy values" copies that one set; "reset" resets only that set.
 */

import { useEffect, useState } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { CheckRow, GroupButtons, SliderRow, SubHeading, mergeKnown, pillButton, useStoredValues } from "@/components/dev/tune/controls"
import type { HouseEngine, HouseSets } from "../house-drawing-engine"
import { HOUSE_SETS, houseSetAt, houseSets, type HouseTuning } from "../house-drawing"

const STORAGE_KEY = "stay:house-tuning-sets"
const load = (saved: unknown): HouseSets => {
  const o = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>
  return { phone: mergeKnown(houseSets.phone, o.phone), laptop: mergeKnown(houseSets.laptop, o.laptop), desktop: mergeKnown(houseSets.desktop, o.desktop) }
}

export function registerHouseTuning(engine: HouseEngine): () => void {
  if (!tuneGroupWanted("line")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) engine.set(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "line", title: "house drawing", render: () => <HouseGroup engine={engine} /> })
}

type NumKey = { [K in keyof HouseTuning]: HouseTuning[K] extends number ? K : never }[keyof HouseTuning]
type BoolKey = { [K in keyof HouseTuning]: HouseTuning[K] extends boolean ? K : never }[keyof HouseTuning]
type Row = { key: NumKey; label: string; note?: string; min: number; max: number; step: number; unit?: string }

const sections: [string, Row[]][] = [
  [
    "the house",
    [
      { key: "houseScale", label: "size", note: "× page width", min: 0.1, max: 0.7, step: 0.01 },
      { key: "houseX", label: "left / right", min: 0.15, max: 0.85, step: 0.01 },
      { key: "hang", label: "hangs below", note: "the band", min: 0, max: 1, step: 0.05 },
      { key: "houseThick", label: "line thickness", min: 0.3, max: 2.5, step: 0.05, unit: "×" },
      { key: "houseOpacity", label: "strength", min: 0.2, max: 1, step: 0.05 },
    ],
  ],
  [
    "timing",
    [
      { key: "houseStart", label: "starts drawing", note: "house top at × screen", min: 0.3, max: 1.2, step: 0.01 },
      { key: "houseEnd", label: "finished", note: "house middle at × screen", min: 0.1, max: 0.9, step: 0.01 },
      { key: "follow", label: "drawing follows", note: "higher = snappier", min: 2, max: 30, step: 1 },
    ],
  ],
  [
    "giant seam word",
    [
      { key: "wordSize", label: "size", note: "× page width", min: 0.08, max: 0.35, step: 0.01 },
      { key: "wordStrength", label: "strength", note: "0 = off", min: 0, max: 0.5, step: 0.01 },
      { key: "wordSpacing", label: "letter spacing", min: -20, max: 20, step: 1, unit: "px" },
      { key: "wordShift", label: "up / down", min: -200, max: 400, step: 2, unit: "px" },
      { key: "wordStart", label: "focus starts", note: "word at × screen", min: 0.5, max: 1.2, step: 0.01 },
      { key: "wordEnd", label: "focus ends", min: 0.1, max: 0.9, step: 0.01 },
      { key: "wordBlur", label: "blur at start", min: 0, max: 40, step: 1, unit: "px" },
    ],
  ],
  [
    "text reveals",
    [
      { key: "fillStart", label: "story fill", note: "starts at × screen", min: 0.5, max: 1, step: 0.01 },
      { key: "fillEnd", label: "story fill", note: "ends at", min: 0.1, max: 0.8, step: 0.01 },
      { key: "dim", label: "unread words", min: 0, max: 0.6, step: 0.01 },
      { key: "letterStart", label: "title letters", note: "start at × screen", min: 0.3, max: 1, step: 0.01 },
      { key: "letterEnd", label: "title letters", note: "end at", min: 0.1, max: 0.9, step: 0.01 },
    ],
  ],
]

const switches: [BoolKey, string][] = [
  ["glow", "window + door glow (and the knob)"],
  ["swap", "colour swap: cream over the dark band"],
]

function HouseGroup({ engine }: { engine: HouseEngine }) {
  const [all, setAll] = useStoredValues(STORAGE_KEY, houseSets, load)
  // the set for the screen you're on follows the window width
  const [cur, setCur] = useState(() => houseSetAt(window.innerWidth))
  useEffect(() => {
    const onResize = () => setCur(houseSetAt(window.innerWidth))
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])
  const values = all[cur]
  const setValues = (fn: (t: HouseTuning) => HouseTuning) => setAll((a) => ({ ...a, [cur]: fn(a[cur]) }))
  const reset = () => setAll((a) => ({ ...a, [cur]: houseSets[cur] }))

  useEffect(() => {
    engine.set(all)
  }, [engine, all])

  return (
    <div>
      <p className="mb-2 rounded-lg bg-roast px-3 py-2 text-[12px] text-cream">
        editing: <b>{HOUSE_SETS.find((x) => x.name === cur)?.label}</b> · resize the window for the others
      </p>
      {sections.map(([title, rows]) => (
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
              onChange={(v) => setValues((s) => ({ ...s, [r.key]: v }))}
            />
          ))}
        </div>
      ))}
      <SubHeading>switches</SubHeading>
      {switches.map(([k, label]) => (
        <CheckRow key={k} label={label} checked={values[k]} onChange={(v) => setValues((s) => ({ ...s, [k]: v }))} />
      ))}

      <GroupButtons values={values} onReset={reset}>
        <button type="button" onClick={engine.replay} className={pillButton}>
          replay
        </button>
      </GroupButtons>
    </div>
  )
}
