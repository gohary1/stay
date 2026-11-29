"use client"

/**
 * DEV ONLY — the shared tuning panel. Loaded by components/dev/DevTune.tsx when the URL has ?tune.
 * Sections add their own groups (see registry.ts); ?tune=hero,entrance picks which ones show.
 * Floating bottom-right, draggable by the title bar, collapses to a "tune" pill.
 */

import { useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react"
import { createPortal } from "react-dom"
import { getTuneGroups, requestedTuneGroups, subscribeTuneGroups } from "./registry"

const subscribeResize = (cb: () => void) => {
  window.addEventListener("resize", cb)
  return () => window.removeEventListener("resize", cb)
}
const getWidth = () => window.innerWidth

// rendered into <body>, so no transformed ancestor can pin the "fixed" panel somewhere else
export default function TunePanel() {
  return createPortal(<Panel />, document.body)
}

function Panel() {
  const width = useSyncExternalStore(subscribeResize, getWidth, getWidth)
  const all = useSyncExternalStore(subscribeTuneGroups, getTuneGroups, getTuneGroups)
  const [wanted] = useState(requestedTuneGroups)
  const groups = wanted ? all.filter((g) => wanted.includes(g.id)) : all
  const [open, setOpen] = useState(() => window.innerWidth >= 768) // phones start as the small pill
  const [closedGroups, setClosedGroups] = useState<string[]>([])
  // null = parked bottom-right; after a drag: the panel's top-left corner (the pill appears there too)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const drag = useRef<{ px: number; py: number; left: number; top: number } | null>(null)

  const onDragStart = (e: ReactPointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button")) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const box = (e.currentTarget.parentElement ?? e.currentTarget).getBoundingClientRect()
    drag.current = { px: e.clientX, py: e.clientY, left: box.left, top: box.top }
  }
  const onDragMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    // keep the title bar (and so the pill) on screen
    const left = Math.min(Math.max(d.left + e.clientX - d.px, 0), window.innerWidth - 80)
    const top = Math.min(Math.max(d.top + e.clientY - d.py, 0), window.innerHeight - 40)
    setPos({ left, top })
  }
  const onDragEnd = () => {
    drag.current = null
  }

  const frame = `fixed z-[1000] font-sans text-roast ${pos ? "" : "bottom-4 right-4"}`
  const shift = pos ? { left: pos.left, top: pos.top } : undefined

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`${frame} rounded-full border-[1.5px] border-roast bg-cream px-4 py-1.5 text-[13px] font-bold shadow-md`}
        style={shift}
      >
        tune
      </button>
    )
  }

  const toggleGroup = (id: string) => setClosedGroups((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]))

  return (
    <div
      role="dialog"
      aria-label="tuning panel (dev only)"
      className={`${frame} w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border-[1.5px] border-roast bg-cream text-[12px] shadow-xl`}
      style={shift}
    >
      <div
        onPointerDown={onDragStart}
        onPointerMove={onDragMove}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
        className="flex cursor-grab select-none items-center justify-between rounded-t-[14px] bg-roast px-3 py-2 text-cream active:cursor-grabbing"
      >
        <span className="text-[13px] font-bold">tune · {width}px</span>
        <button type="button" onClick={() => setOpen(false)} className="cursor-pointer px-1 text-[13px] font-bold" aria-label="collapse">
          –
        </button>
      </div>

      <div className="max-h-[70vh] overflow-y-auto px-3 pb-3 max-md:max-h-[50vh]">
        {groups.length === 0 && (
          <p className="py-3 opacity-70">
            no groups here{wanted ? ` for “${wanted.join(", ")}”` : ""} — try ?tune for all
          </p>
        )}
        {groups.map((g) => {
          const isOpen = !closedGroups.includes(g.id)
          return (
            <section key={g.id} data-tune-group={g.id} className="border-b border-roast/15 py-2 last:border-b-0">
              <button
                type="button"
                onClick={() => toggleGroup(g.id)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between text-left text-[13px] font-bold"
              >
                {g.title}
                <span aria-hidden="true" className="opacity-60">
                  {isOpen ? "–" : "+"}
                </span>
              </button>
              {isOpen && <div className="pt-1">{g.render()}</div>}
            </section>
          )
        })}
      </div>
    </div>
  )
}
