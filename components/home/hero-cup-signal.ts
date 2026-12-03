/**
 * "The hero cup's live 3D is up": a tiny signal from HeroCup.tsx to anything on the homepage that should wait
 * for it before doing heavy work of its own (the v60 film's download / preparing: V60Film.tsx), so the hero
 * cup always goes first.
 */
let live = false
let loading = false
const waiting = new Set<() => void>()

/** HeroCup.tsx: the live cup has started loading (its model is downloading) */
export function markCupLoading() {
  loading = true
}

/** is the hero cup's 3D on its way (or already up)? */
export const cupLoading = () => loading || live

/** HeroCup.tsx: the live cup has drawn its first frame */
export function markCupLive() {
  live = true
  for (const cb of waiting) cb()
  waiting.clear()
}

/** HeroCup.tsx unmounts (left the homepage): the next visit starts over */
export function resetCupLive() {
  live = false
  loading = false
}

/** runs `cb` once the live cup is up (straight away if it already is); returns a cancel function */
export function onCupLive(cb: () => void): () => void {
  if (live) {
    cb()
    return () => {}
  }
  waiting.add(cb)
  return () => waiting.delete(cb)
}
