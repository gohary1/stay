"use client"

/**
 * DEV ONLY — the "v60 film" group in the shared tuning panel (?tune=pour).
 * V60Film.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Defaults: v60FilmDefaults in ../v60-film.ts — paste "copy values" there to keep them.
 */

import { useEffect } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { GroupButtons, SelectRow, SliderRow, SubHeading, mergeKnown, useStoredValues } from "@/components/dev/tune/controls"
import {
  filmEaseNames,
  v60FilmDefaults,
  wordCases,
  wordColors,
  wordDirs,
  wordStyles,
  type V60FilmTuning,
  type WordColor,
} from "../v60-film"

export type V60FilmTuneApi = { set: (values: V60FilmTuning) => void }

const KEY = "stay-tune-v60-film"
const load = (saved: unknown) => mergeKnown(v60FilmDefaults, saved)

type NumKey = { [K in keyof V60FilmTuning]: V60FilmTuning[K] extends number ? K : never }[keyof V60FilmTuning]
type Row = [key: NumKey, label: string, min: number, max: number, step: number, note?: string]

const FILM: Row[] = [
  ["chapterVh", "scroll / chapter", 50, 160, 5, "vh, desktop"],
  ["chapterVhPhone", "scroll / chapter", 40, 160, 5, "vh, phones ≤700px"],
  ["moveShare", "move vs hold", 0.2, 0.9, 0.05],
  ["drift", "push-in on hold", 0, 0.2, 0.01],
  ["slowmo", "pour speed", 0.1, 1, 0.05, 'in "pour"'],
  ["glow", "glow strength", 0.3, 1.6, 0.05],
  ["lean", "mouse lean", 0, 3, 0.1],
]
const WORDS: Row[] = [
  ["wordSize", "size", 0.15, 0.8, 0.01],
  ["wordY", "up / down", 0.2, 0.85, 0.01],
  ["wordSlide", "travel", 0, 1.5, 0.05, "how far they move"],
  ["wordGap", "word gap", 0.05, 0.6, 0.01],
  ["wordSpacing", "letter spacing", -0.08, 0.2, 0.005],
  ["wordOpacity", "outline strength", 0, 1, 0.02],
  ["wordStroke", "outline thickness", 1, 12, 0.5],
  ["wordFill", "fill strength", 0, 0.6, 0.02],
  ["wordBlur", "softness", 0, 20, 0.5, "blur"],
  ["wordWeight", "weight", 300, 900, 100],
]
const colorNames = Object.keys(wordColors) as WordColor[]

/** adds the group when the URL asks for it (?tune or ?tune=pour); returns a function that removes it again */
export function registerV60FilmTuning(api: V60FilmTuneApi): () => void {
  if (!tuneGroupWanted("pour")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) api.set(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "pour", title: "v60 film", render: () => <FilmGroup api={api} /> })
}

function FilmGroup({ api }: { api: V60FilmTuneApi }) {
  const [values, setValues, reset] = useStoredValues(KEY, v60FilmDefaults, load)
  useEffect(() => api.set(values), [api, values])
  const set = <K extends keyof V60FilmTuning>(k: K, v: V60FilmTuning[K]) => setValues((prev) => ({ ...prev, [k]: v }))
  const slider = ([k, label, min, max, step, note]: Row) => (
    <SliderRow key={k} label={label} note={note} min={min} max={max} step={step} value={values[k]} onChange={(v) => set(k, v)} />
  )

  return (
    <div>
      <SubHeading>the film</SubHeading>
      {FILM.map(slider)}
      <SelectRow label="camera easing" value={values.ease} options={filmEaseNames} onChange={(v) => set("ease", v)} />

      <SubHeading>giant words</SubHeading>
      <SelectRow label="style" value={values.wordStyle} options={wordStyles} onChange={(v) => set("wordStyle", v)} />
      <SelectRow label="colour" value={values.wordColor} options={colorNames} onChange={(v) => set("wordColor", v)} />
      <SelectRow label="letters" value={values.wordCase} options={wordCases} onChange={(v) => set("wordCase", v)} />
      <SelectRow label="direction" value={values.wordDir} options={wordDirs} onChange={(v) => set("wordDir", v)} />
      {WORDS.map(slider)}

      <GroupButtons values={values} onReset={reset} />
    </div>
  )
}
