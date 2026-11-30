"use client"

/**
 * DEV ONLY — the "reviews" group in the shared tuning panel (?tune=reviews).
 * ReviewRows.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Defaults: reviewsDefaults in ../reviews-tuning.ts — paste "copy values" there to keep them.
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { GroupButtons, SliderRow, mergeKnown, useStoredValues } from "@/components/dev/tune/controls"
import { reviewsDefaults, type ReviewsTuning } from "../reviews-tuning"

export type ReviewsTuneApi = { set: (values: ReviewsTuning) => void }

const KEY = "stay-tune-reviews"
const load = (saved: unknown): ReviewsTuning => mergeKnown(reviewsDefaults, saved)

const ROWS: [key: keyof ReviewsTuning, label: string, min: number, max: number, step: number, unit: string, note?: string][] = [
  ["rowASeconds", "top row", 15, 150, 1, "s", "seconds per loop"],
  ["rowBSeconds", "bottom row", 15, 150, 1, "s", "seconds per loop"],
  ["cardWidth", "card width", 200, 440, 5, "px"],
  ["gap", "gap", 6, 48, 1, "px"],
]

/** adds the group when the URL asks for it (?tune or ?tune=reviews); returns a function that removes it again */
export function registerReviewsTuning(api: ReviewsTuneApi): () => void {
  if (!tuneGroupWanted("reviews")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) api.set(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "reviews", title: "reviews", render: () => <ReviewsGroup api={api} /> })
}

function ReviewsGroup({ api }: { api: ReviewsTuneApi }) {
  const [values, setValues, reset] = useStoredValues(KEY, reviewsDefaults, load)
  useEffect(() => api.set(values), [api, values])
  return (
    <div>
      {ROWS.map(([k, label, min, max, step, unit, note]) => (
        <SliderRow
          key={k}
          label={label}
          note={note}
          min={min}
          max={max}
          step={step}
          unit={unit}
          value={values[k]}
          onChange={(v) => setValues((prev) => ({ ...prev, [k]: v }))}
        />
      ))}
      <GroupButtons values={values} onReset={reset} />
    </div>
  )
}
