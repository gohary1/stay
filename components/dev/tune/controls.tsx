"use client"

/** DEV ONLY — building blocks for tuning groups: rows, buttons and remembered values. */

import { useEffect, useState, type ReactNode } from "react"

export const round = (v: number, step: number) => Number(v.toFixed((String(step).split(".")[1] ?? "").length))

const rowClass = "grid grid-cols-[92px_1fr_52px] items-center gap-2 py-[3px]"

export function SliderRow(props: {
  label: string
  note?: string
  min: number
  max: number
  step: number
  unit?: string
  /** null = "auto"; the slider then sits at autoValue */
  value: number | null
  autoValue?: number
  onChange: (v: number) => void
}) {
  const { label, note, min, max, step, unit, value, autoValue, onChange } = props
  const isAuto = value == null
  const v = isAuto ? (autoValue ?? min) : value
  return (
    <label className={rowClass}>
      <span className="leading-tight">
        {label}
        {note && <span className="block text-[10px] opacity-60">{note}</span>}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={v}
        onChange={(e) => onChange(round(Number(e.target.value), step))}
        className="w-full accent-roast"
      />
      <span className="text-right tabular-nums">{isAuto ? <span className="opacity-60">auto</span> : `${v}${unit ?? ""}`}</span>
    </label>
  )
}

export function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 py-1">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-roast" />
      {label}
    </label>
  )
}

export function SelectRow<T extends string>(props: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <label className={rowClass}>
      <span className="leading-tight">{props.label}</span>
      <select
        value={props.value}
        onChange={(e) => props.onChange(e.target.value as T)}
        className="col-span-2 rounded-md border border-roast/40 bg-cream px-1.5 py-1 text-[12px]"
      >
        {props.options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  )
}

export function SubHeading({ children }: { children: ReactNode }) {
  return <p className="mb-1 mt-3 text-[10px] font-bold uppercase tracking-[0.18em] opacity-60">{children}</p>
}

export const pillButton = "cursor-pointer rounded-full border-[1.5px] border-roast px-3 py-1.5 text-[12px] font-bold"

/** "copy values" (JSON of `values`) + "reset", with room for extra buttons in front */
export function GroupButtons({ values, onReset, children }: { values: unknown; onReset: () => void; children?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(values, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    } catch {
      console.log("[tune] clipboard blocked — values:", JSON.stringify(values, null, 2))
    }
  }
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {children}
      <button type="button" onClick={copy} className={`${pillButton} flex-1 bg-roast text-cream`}>
        {copied ? "copied" : "copy values"}
      </button>
      <button type="button" onClick={onReset} className={pillButton}>
        reset
      </button>
    </div>
  )
}

/**
 * Values remembered in localStorage under `key` (nothing stored while they equal the defaults).
 * `load` turns the stored JSON back into values (drop unknown keys, fill missing ones).
 */
export function useStoredValues<T>(key: string, defaults: T, load: (saved: unknown) => T) {
  const [values, setValues] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? load(JSON.parse(raw)) : defaults
    } catch {
      return defaults
    }
  })
  useEffect(() => {
    const json = JSON.stringify(values)
    if (json === JSON.stringify(defaults)) localStorage.removeItem(key)
    else localStorage.setItem(key, json)
  }, [key, values, defaults])
  const reset = () => {
    localStorage.removeItem(key)
    setValues(defaults)
  }
  return [values, setValues, reset] as const
}

/** keeps only the keys `defaults` has, taking saved values where present */
export function mergeKnown<T extends object>(defaults: T, saved: unknown): T {
  const out = { ...defaults } as Record<string, unknown>
  if (saved && typeof saved === "object") {
    for (const k of Object.keys(out)) if (k in saved) out[k] = (saved as Record<string, unknown>)[k]
  }
  return out as T
}
