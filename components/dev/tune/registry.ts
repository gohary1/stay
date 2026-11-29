/**
 * DEV ONLY — the list of tuning groups the shared panel shows.
 * A section joins by calling registerTuneGroup() from its own dev-only file (loaded behind a
 * NODE_ENV === "development" check), and leaves with the function it returns.
 * The URL picks which groups show: ?tune (all), ?tune=hero, ?tune=hero,entrance …
 */
import type { ReactNode } from "react"

export type TuneGroup = {
  /** the name used in the URL (?tune=<id>) */
  id: string
  title: string
  render: () => ReactNode
}

let groups: TuneGroup[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function registerTuneGroup(group: TuneGroup): () => void {
  groups = [...groups.filter((g) => g.id !== group.id), group]
  emit()
  return () => {
    groups = groups.filter((g) => g !== group)
    emit()
  }
}

export const subscribeTuneGroups = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}
export const getTuneGroups = () => groups

/** the group ids asked for in the URL, or null for "all" (?tune with no list) */
export function requestedTuneGroups(): string[] | null {
  const v = new URLSearchParams(window.location.search).get("tune")
  if (!v) return null
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

/** whether this group should load at all (sections call this before loading their dev file) */
export function tuneGroupWanted(id: string): boolean {
  const params = new URLSearchParams(window.location.search)
  if (!params.has("tune")) return false
  const list = requestedTuneGroups()
  return list == null || list.includes(id)
}
