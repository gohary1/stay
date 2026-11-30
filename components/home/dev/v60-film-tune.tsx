"use client"

/**
 * DEV ONLY — the "v60 film" group in the shared tuning panel (?tune=pour).
 * V60Film.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Defaults: v60FilmDefaults in ../v60-film.ts — paste "copy values" there to keep them.
 * The film has two sets of settings: phones (≤700px) and desktop + tablet. The panel edits the set
 * for the screen you're on; the two scroll lengths are shown on both.
 */

import { useEffect, useSyncExternalStore } from "react"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { CheckRow, GroupButtons, SelectRow, SliderRow, SubHeading, mergeKnown, useStoredValues } from "@/components/dev/tune/controls"
import {
  filmBandAt,
  filmEaseNames,
  v60FilmDefaults,
  wordCases,
  wordColors,
  wordDirs,
  wordStyles,
  type FilmLook,
  type V60FilmTuning,
  type WordColor,
} from "../v60-film"

export type V60FilmTuneApi = { set: (values: V60FilmTuning) => void }

const KEY = "stay-tune-v60-film-2" // -2: the settings split into phone + desktop (the old flat values are dropped)
const load = (saved: unknown): V60FilmTuning => {
  const s = (saved ?? {}) as Partial<Record<keyof V60FilmTuning, unknown>>
  return {
    ...mergeKnown(v60FilmDefaults, saved),
    desktop: mergeKnown(v60FilmDefaults.desktop, s.desktop),
    phone: mergeKnown(v60FilmDefaults.phone, s.phone),
  }
}

type NumKey = { [K in keyof FilmLook]: FilmLook[K] extends number ? K : never }[keyof FilmLook]
type Row = [key: NumKey, label: string, min: number, max: number, step: number, note?: string]

const FILM: Row[] = [
  ["moveShare", "move vs hold", 0.2, 0.9, 0.05],
  ["drift", "push-in on hold", 0, 0.2, 0.01],
  ["slowmo", "pour speed", 0.1, 1, 0.05, 'in "pour"'],
  ["glow", "glow strength", 0.3, 1.6, 0.05],
  ["lean", "mouse lean", 0, 3, 0.1],
]
const WORDS: Row[] = [
  ["wordSize", "size", 0.05, 0.8, 0.01],
  ["wordY", "up / down", 0.2, 0.85, 0.01],
  ["wordSlide", "travel", 0, 2.5, 0.05, "how far they move"],
  ["wordGap", "word gap", 0.05, 0.6, 0.01],
  ["wordSpacing", "letter spacing", -0.08, 0.2, 0.005],
  ["wordOpacity", "outline strength", 0, 1, 0.02],
  ["wordStroke", "outline thickness", 1, 12, 0.5],
  ["wordFill", "fill strength", 0, 0.6, 0.02],
  ["wordBlur", "softness", 0, 20, 0.5, "blur"],
  ["wordWeight", "weight", 300, 900, 100],
]
type ScrollKey = "follow" | "maxChaptersPerSecond" | "settleRange" | "curtainIn" | "curtainOut"
const SCROLL: [key: ScrollKey, label: string, min: number, max: number, step: number, note?: string][] = [
  ["follow", "camera follow", 3, 25, 1, "higher = snappier"],
  ["maxChaptersPerSecond", "max speed", 0.5, 4, 0.1, "chapters / second"],
  ["settleRange", "settle range", 0, 0.5, 0.01, "share of a chapter"],
  ["curtainIn", "curtain fade-in", 0.05, 1, 0.05, "seconds"],
  ["curtainOut", "curtain fade-out", 0.05, 1, 0.05, "seconds"],
]
const colorNames = Object.keys(wordColors) as WordColor[]

const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb)
  return () => window.removeEventListener("resize", cb)
}
const getWidth = () => window.innerWidth

/** adds the group when the URL asks for it (?tune or ?tune=pour); returns a function that removes it again */
export function registerV60FilmTuning(api: V60FilmTuneApi): () => void {
  if (!tuneGroupWanted("pour")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    localStorage.removeItem("stay-tune-v60-film") // the old flat values
    const raw = localStorage.getItem(KEY)
    if (raw) api.set(load(JSON.parse(raw)))
  } catch {}
  return registerTuneGroup({ id: "pour", title: "v60 film", render: () => <FilmGroup api={api} /> })
}

function FilmGroup({ api }: { api: V60FilmTuneApi }) {
  const [values, setValues, reset] = useStoredValues(KEY, v60FilmDefaults, load)
  const band = filmBandAt(useSyncExternalStore(subscribeResize, getWidth, getWidth))
  const look = values[band]
  useEffect(() => api.set(values), [api, values])

  const setLook = <K extends keyof FilmLook>(k: K, v: FilmLook[K]) =>
    setValues((prev) => ({ ...prev, [band]: { ...prev[band], [k]: v } }))
  const slider = ([k, label, min, max, step, note]: Row) => (
    <SliderRow key={k} label={label} note={note} min={min} max={max} step={step} value={look[k]} onChange={(v) => setLook(k, v)} />
  )

  return (
    <div>
      <p className="mb-1 text-[11px] opacity-70">
        editing: <b>{band === "phone" ? "phones (≤700px)" : "desktop + tablet"}</b>
      </p>

      <SubHeading>scroll length</SubHeading>
      <SliderRow
        label="desktop"
        note="vh per chapter"
        min={50}
        max={160}
        step={5}
        value={values.chapterVh}
        onChange={(v) => setValues((prev) => ({ ...prev, chapterVh: v }))}
      />
      <SliderRow
        label="phones"
        note="vh per chapter"
        min={40}
        max={160}
        step={5}
        value={values.chapterVhPhone}
        onChange={(v) => setValues((prev) => ({ ...prev, chapterVhPhone: v }))}
      />

      <SubHeading>camera vs scroll</SubHeading>
      {SCROLL.map(([k, label, min, max, step, note]) => (
        <SliderRow
          key={k}
          label={label}
          note={note}
          min={min}
          max={max}
          step={step}
          value={values[k]}
          onChange={(v) => setValues((prev) => ({ ...prev, [k]: v }))}
        />
      ))}
      <CheckRow label="settle on stop" checked={values.settle} onChange={(v) => setValues((prev) => ({ ...prev, settle: v }))} />

      <SubHeading>the film</SubHeading>
      {FILM.map(slider)}
      <SelectRow label="camera easing" value={look.ease} options={filmEaseNames} onChange={(v) => setLook("ease", v)} />

      <SubHeading>giant words</SubHeading>
      <SelectRow label="style" value={look.wordStyle} options={wordStyles} onChange={(v) => setLook("wordStyle", v)} />
      <SelectRow label="colour" value={look.wordColor} options={colorNames} onChange={(v) => setLook("wordColor", v)} />
      <SelectRow label="letters" value={look.wordCase} options={wordCases} onChange={(v) => setLook("wordCase", v)} />
      <SelectRow label="direction" value={look.wordDir} options={wordDirs} onChange={(v) => setLook("wordDir", v)} />
      {WORDS.map(slider)}

      <GroupButtons values={values} onReset={reset} />
    </div>
  )
}
