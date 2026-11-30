"use client"

/**
 * DEV ONLY — the "full stop line" group in the shared tuning panel (/?tune=line) + the path editor.
 * FullStopLine.tsx loads this file only inside a NODE_ENV === "development" check when the URL has ?tune,
 * so none of it ships. Values → components/home/full-stop-line.ts (fullStopDefaults). Changes show live.
 *
 * Path editor ("edit path"): numbered handles for the route's turning points, a dashed preview of the
 * whole line, add / remove a point. It edits `route` from 768px wide and `phoneRoute` below that.
 * Points keep the same section-relative coordinates (x = share of the width, y = share of that section).
 * "copy values" includes both routes.
 */

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"
import { createPortal } from "react-dom"
import { registerTuneGroup, tuneGroupWanted } from "@/components/dev/tune/registry"
import { CheckRow, GroupButtons, SliderRow, SubHeading, mergeKnown, pillButton, useStoredValues } from "@/components/dev/tune/controls"
import type { EditInfo, FullStopEngine } from "../full-stop-engine"
import { fullStopDefaults, type FullStopTuning, type RoutePoint, type RouteSection } from "../full-stop-line"

const STORAGE_KEY = "stay:line-tuning"
const load = (saved: unknown) => mergeKnown(fullStopDefaults, saved)

type Hooks = {
  /** the period's hop timing (CSS variables on its span) */
  setHop: (delay: number, ms: number) => void
  /** back to the top, hop again */
  replay: () => void
}

export function registerFullStopTuning(engine: FullStopEngine, hooks: Hooks): () => void {
  if (!tuneGroupWanted("line")) return () => {}
  // saved values apply straight away, even before the group is opened
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const t = load(JSON.parse(raw))
      engine.set(t)
      hooks.setHop(t.hopDelay, t.hopMs)
    }
  } catch {}
  return registerTuneGroup({ id: "line", title: "full stop line", render: () => <LineGroup engine={engine} hooks={hooks} /> })
}

type NumKey = { [K in keyof FullStopTuning]: FullStopTuning[K] extends number ? K : never }[keyof FullStopTuning]
type Row = { key: NumKey; label: string; note?: string; min: number; max: number; step: number; unit?: string }

const sections: [string, Row[]][] = [
  [
    "the line",
    [
      { key: "lineWidth", label: "thickness", min: 1, max: 8, step: 0.5, unit: "px" },
      { key: "lineOpacity", label: "strength", min: 0.1, max: 1, step: 0.05 },
      { key: "dotSize", label: "the dot size", min: 0.5, max: 2, step: 0.05, unit: "×" },
    ],
  ],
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
      { key: "introShare", label: "drawn on load", min: 0, max: 0.5, step: 0.01 },
      { key: "introMs", label: "load drawing", note: "time", min: 400, max: 4000, step: 100, unit: "ms" },
      { key: "finish", label: "finishes when", note: "signatures top at × screen", min: 0.1, max: 0.9, step: 0.01 },
      { key: "follow", label: "pen follows", note: "higher = snappier", min: 2, max: 30, step: 1 },
      { key: "hopDelay", label: "hops start", note: "after load", min: 0, max: 3000, step: 50, unit: "ms" },
      { key: "hopMs", label: "one hop", min: 300, max: 2000, step: 50, unit: "ms" },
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

const r3 = (v: number) => Math.round(v * 1000) / 1000
/** a px position inside the area → a route point in section coordinates */
function toPoint(info: EditInfo, x: number, y: number): RoutePoint {
  const { secs } = info
  const s: RouteSection = y < secs.band.y ? "hero" : y < secs.next.y ? "band" : "next"
  return { s, x: r3(x / secs.W), y: r3((y - secs[s].y) / secs[s].h) }
}

function LineGroup({ engine, hooks }: { engine: FullStopEngine; hooks: Hooks }) {
  const [values, setValues, reset] = useStoredValues(STORAGE_KEY, fullStopDefaults, load)
  const [editing, setEditing] = useState(false)
  const set = (k: NumKey, v: number) => setValues((s) => ({ ...s, [k]: v }))

  useEffect(() => {
    engine.set(values)
    hooks.setHop(values.hopDelay, values.hopMs)
  }, [engine, hooks, values])

  return (
    <div>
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
              onChange={(v) => set(r.key, v)}
            />
          ))}
        </div>
      ))}
      <SubHeading>colour swap</SubHeading>
      <CheckRow label="cream over the dark band" checked={values.swap} onChange={(v) => setValues((s) => ({ ...s, swap: v }))} />

      <GroupButtons values={values} onReset={reset}>
        <button type="button" onClick={() => setEditing((e) => !e)} className={`${pillButton} ${editing ? "bg-roast text-cream" : ""}`}>
          {editing ? "editing path…" : "edit path"}
        </button>
        <button type="button" onClick={hooks.replay} className={pillButton}>
          replay
        </button>
      </GroupButtons>

      {editing && <PathEditor engine={engine} setValues={setValues} onDone={() => setEditing(false)} />}
    </div>
  )
}

type SetValues = (fn: (s: FullStopTuning) => FullStopTuning) => void

/** draggable numbered handles over the page + a small bar (add / remove / done) */
function PathEditor({ engine, setValues, onDone }: { engine: FullStopEngine; setValues: SetValues; onDone: () => void }) {
  const [info, setInfo] = useState<EditInfo | null>(null)
  const [sel, setSel] = useState(-1)
  const dragging = useRef(false)
  const [layer] = useState(() => {
    const d = document.createElement("div")
    d.setAttribute("aria-hidden", "true")
    d.style.cssText = "position:absolute;inset:0;z-index:15;pointer-events:none"
    return d
  })

  // show the dashed preview; every rebuild hands back the new handle positions (not while dragging)
  useEffect(() => {
    engine.root.appendChild(layer)
    engine.setEditing(true, (i) => {
      if (!dragging.current) setInfo({ ...i, routePx: i.routePx.map((p) => [...p] as [number, number]) })
    })
    return () => {
      engine.setEditing(false, null)
      layer.remove()
    }
  }, [engine, layer])

  const update = useCallback(
    (fn: (route: RoutePoint[]) => RoutePoint[]) => {
      if (!info) return
      setValues((s) => ({ ...s, [info.routeKey]: fn(s[info.routeKey].map((p) => ({ ...p }))) }))
    },
    [info, setValues],
  )

  const startDrag = (i: number, e: ReactPointerEvent<HTMLDivElement>) => {
    if (!info) return
    e.preventDefault()
    setSel(i)
    dragging.current = true
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const move = (ev: PointerEvent) => {
      const r = engine.root.getBoundingClientRect()
      const x = ev.clientX - r.left
      const y = ev.clientY - r.top
      el.style.left = `${x}px`
      el.style.top = `${y}px`
      update((route) => {
        route[i] = toPoint(info, x, y)
        return route
      })
    }
    const up = () => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      dragging.current = false
      engine.rebuild()
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
  }

  const add = () => {
    if (!info) return
    const n = info.routePx.length
    const i = sel < 0 ? n - 1 : sel
    const a = info.routePx[i]
    const b = info.routePx[i + 1] ?? [a[0] - 120, a[1] + 80]
    update((route) => {
      route.splice(i + 1, 0, toPoint(info, (a[0] + b[0]) / 2 + 40, (a[1] + b[1]) / 2))
      return route
    })
    setSel(i + 1)
  }
  const remove = () => {
    if (!info || sel < 0 || info.routePx.length <= 1) return
    update((route) => {
      route.splice(sel, 1)
      return route
    })
    setSel((s) => Math.min(s, info.routePx.length - 2))
  }

  const dot = "absolute grid place-items-center rounded-full font-sans font-semibold"
  return (
    <>
      {info &&
        createPortal(
          <>
            {info.fixedPx.map((p, i) => (
              <div
                key={`f${i}`}
                className={`${dot} size-4 -translate-x-1/2 -translate-y-1/2 bg-roast/50`}
                style={{ left: p[0], top: p[1] }}
              />
            ))}
            {info.routePx.map((p, i) => (
              <div
                key={`${info.routeKey}${i}`}
                onPointerDown={(e) => startDrag(i, e)}
                className={`${dot} pointer-events-auto size-[26px] -translate-x-1/2 -translate-y-1/2 cursor-grab select-none text-[11px] text-cream shadow-md ${
                  i === sel ? "bg-roast ring-[3px] ring-caramel" : "bg-caramel ring-[3px] ring-cream"
                }`}
                style={{ left: p[0], top: p[1], touchAction: "none" }}
              >
                {i + 1}
              </div>
            ))}
          </>,
          layer,
        )}
      {createPortal(
        <div className="fixed bottom-4 left-16 z-[1001] flex flex-wrap items-center gap-1.5 font-sans text-[12px] text-roast">
          <span className="rounded-full bg-roast/85 px-3 py-2 text-cream">
            {info?.routeKey === "phoneRoute" ? "phone route" : "route"} · drag the points, click one to select it
          </span>
          <button type="button" onClick={add} className={`${pillButton} bg-cream`}>
            + add point after selected
          </button>
          <button type="button" onClick={remove} className={`${pillButton} bg-cream`}>
            − remove selected
          </button>
          <button type="button" onClick={onDone} className={`${pillButton} bg-roast text-cream`}>
            done
          </button>
        </div>,
        document.body,
      )}
    </>
  )
}
