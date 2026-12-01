/**
 * The two tiny scripts behind the stay. preloader.
 *
 * They're sent inline with the HTML (not with the site's JS bundle), so they run the moment the
 * page arrives. On a slow connection the bundle can take 2–3 s; waiting for it would blow the 3 s
 * budget. Each function is turned into text with .toString(), so it must not use anything from
 * outside itself (no imports, no outer variables). Everything it needs comes in through `o`.
 *
 * Motion + timing are a port of F:\blender\stay_cup\web\preloader-reference.html. Two changes,
 * to follow the "transform + opacity only" rule: the progress line grows with scaleX instead of
 * width, and the curtain's curved edge is a separate half-ellipse that grows with scaleY instead
 * of an animated border-radius. Same look.
 */

/** The motion numbers (ms, % of the letter height, CSS curves). Source: components/layout/preloader-timing.ts */
export type PreloaderMotion = {
  letterDrop: number
  letterStagger: number
  dropDistance: number
  letterSquash: number
  letterEasing: string
  hopHeight: number
  hopSpeed: number
  hopStagger: number
  dotDropHeight: number
  dotBounces: number
  dotDuration: number
  wordSquish: number
  curtainDuration: number
  curtainDepth: number
  curtainEasing: string
  quoteDelay: number
}

export type PreloaderOptions = {
  /** id of the overlay element */
  id: string
  /** id of the wrapper around the site (made inert while the overlay shows) */
  siteId: string
  /** localStorage key: set once the full preloader has played in this browser */
  key: string
  minShow: number
  readyCap: number
  /** hard limit: the curtain is fully up this many ms after the page was opened (navigation start) */
  deadline: number
  /** repeat visits (files already cached): shorter waits and quicker motion */
  fast: { minShow: number; readyCap: number; speed: number }
  m: PreloaderMotion
  quotes: string[]
  /** print the total time to the console (dev only) */
  log: boolean
  /** dev panel replay only: fake loading time (ms) and slow motion (4 = 0.25× speed) */
  test?: { load: number; slow: number }
  /** dev only: localStorage key of tuned values, used on page loads with ?tune */
  dev?: string
}

/**
 * Runs in <head>, before the first paint. The preloader shows on every full page load:
 * - `preloader-on` (locks scrolling) and `preloader-wait` (holds the hero entrance until the
 *   "stay:preloader-done" event). A timer clears both at the deadline (3 s after the page was opened),
 *   in case anything breaks.
 * - Seen before in this browser → also `preloader-fast` (files are cached, so the quick version plays).
 * - Not-found page (Next puts <meta name="robots" content="noindex"> in its head, above this script)
 *   → `preloader-skip` instead: no preloader, the 404 page shows straight away.
 */
export function preloaderHead(key: string, deadline: number) {
  const d = document.documentElement
  if (document.querySelector('meta[name="robots"][content*="noindex"]')) {
    d.classList.add("preloader-skip")
    return
  }
  d.classList.add("preloader-on", "preloader-wait")
  try {
    if (localStorage.getItem(key) === "1") d.classList.add("preloader-fast")
  } catch {
    // storage blocked (private mode etc.): just play the full version
  }
  const go = () => d.classList.remove("preloader-wait")
  addEventListener("stay:preloader-done", go, { once: true })
  setTimeout(() => {
    go()
    d.classList.remove("preloader-on")
    document.getElementById("stay-site")?.removeAttribute("inert")
  }, Math.max(0, deadline - performance.now()) + 50)
}

/** Runs right after the overlay markup, so the letters start dropping on the first paint. */
export function preloaderEngine(o: PreloaderOptions) {
  // dev + ?tune: a refresh plays the values tuned in the panel (never in production: no `dev` key there)
  if (o.dev && /[?&]tune/.test(location.search)) {
    try {
      const saved = localStorage.getItem(o.dev)
      if (saved) o = { ...o, ...JSON.parse(saved) }
    } catch {
      // ignore broken saved values
    }
  }
  const d = document.documentElement
  const found = document.getElementById(o.id)
  if (!found) return
  const pre: HTMLElement = found
  // not-found page: the head script decided to skip it
  if (d.classList.contains("preloader-skip")) {
    pre.classList.add("is-done")
    dispatchEvent(new Event("stay:preloader-done"))
    return
  }
  // repeat visit: everything below plays `speed` times as long (0.6 = 40% quicker)
  const fast = d.classList.contains("preloader-fast")
  const m = o.m
  const slow = o.test ? o.test.slow : 1
  let S = (fast ? o.fast.speed : 1) * slow
  const T = (ms: number) => ms * S
  let minShow = (fast ? o.fast.minShow : o.minShow) * slow
  let readyCap = (fast ? o.fast.readyCap : o.readyCap) * slow
  const n = (v: number) => Math.round(v * 10000) / 10000

  const t0 = performance.now()
  performance.mark("stay:preloader-start")
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches

  // ---- the hard deadline: the curtain is fully up by o.deadline ms after the page was opened
  // (performance.now() counts from then). On a slow connection this script itself only runs ~2 s in,
  // so the whole show is squeezed to fit what's left, and the "stop waiting" moment comes early enough
  // for the exit (dot + curtain) to finish in time. Dev panel replays (o.test) play at their own pace.
  const hard = !o.test
  const exitMs = () => T(reduce ? 300 : m.dotDuration + 90 + m.curtainDuration)
  const left = hard ? o.deadline - t0 - 50 : Infinity
  if (left < minShow + exitMs()) {
    const k = Math.max(0.15, left / (minShow + exitMs()))
    S *= k
    minShow *= k
  }
  readyCap = Math.max(0, Math.min(readyCap, left - exitMs()))
  minShow = Math.min(minShow, readyCap)
  const word = pre.querySelector(".preloader__word") as HTMLElement
  const Ls = Array.from(pre.querySelectorAll<HTMLElement>(".preloader__L"))
  const letters = Ls.slice(0, 4)
  const dot = Ls[4]
  const hs = letters.map((L) => L.firstElementChild as HTMLElement)
  const quote = pre.querySelector(".preloader__quote") as HTMLElement
  const track = pre.querySelector(".preloader__bar") as HTMLElement
  const bar = track.firstElementChild as HTMLElement
  const bg = pre.querySelector(".preloader__bg") as HTMLElement
  const edge = pre.querySelector(".preloader__edge") as HTMLElement
  const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
  const dispatch = (name: string) => dispatchEvent(new Event(name))

  // the hop (CSS) and the curtain's curved edge read these; repeat visits don't speed up the hop
  pre.style.setProperty("--pl-hop-dur", `${m.hopSpeed * slow}ms`)
  pre.style.setProperty("--pl-hop-stagger", `${m.hopStagger * slow}ms`)
  pre.style.setProperty("--pl-hop-h", `${m.hopHeight}%`)
  pre.style.setProperty("--pl-curve", `${m.curtainDepth}vh`)

  // Backstop: a curtain lift booked now on the page's clock (which starts when the page was opened), to
  // finish exactly at the deadline. The browser's compositor plays it on its own, so even if the page's
  // JavaScript is busy (starting up, building the 3D) when the time comes, the curtain still goes up on time.
  // If the normal exit starts earlier, it replaces this one.
  const backD = T(reduce ? 300 : m.curtainDuration)
  const backAt = o.deadline - backD
  const backstop: Animation | null =
    hard && pre.animate
      ? pre.animate(reduce ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: "none" }, { transform: "translateY(-100%)" }], {
          duration: backD,
          easing: m.curtainEasing,
          fill: "forwards",
        })
      : null
  if (backstop) backstop.startTime = backAt // pinned: not "from the first frame", which can itself be late
  /** is it already the backstop's time? (the normal exit can no longer finish by the deadline) */
  const backstopStarted = () => !!backstop && performance.now() >= backAt

  let ended = false
  const site = () => document.getElementById(o.siteId)
  const end = () => {
    ended = true
    pre.classList.add("is-done")
    d.classList.remove("preloader-on")
    site()?.removeAttribute("inert")
    try {
      localStorage.setItem(o.key, "1")
    } catch {
      // storage blocked: it'll simply show again next time
    }
  }

  // very old browser without the Web Animations API: skip straight to the site
  if (!pre.animate) {
    dispatch("stay:preloader-done")
    end()
    return
  }

  // the site HTML comes after this script: wait for it, then make it inert while we cover it
  const domReady = new Promise<void>((r) => {
    if (document.readyState !== "loading") r()
    else document.addEventListener("DOMContentLoaded", () => r(), { once: true })
  })
  domReady.then(() => {
    if (!ended) site()?.setAttribute("inert", "")
  })

  // The hero's entrance (headline rise + fades: CSS animations, held by html.preloader-wait) starts on the
  // curtain's beat. Booked on the page clock too, at the deadline's beat, so the page is really there by
  // the deadline even if JavaScript is busy then; the normal exit re-books it to its own (earlier) beat.
  // The cup's box (normally shown by HeroCup's flight) gets a plain fade in place at that beat, which the
  // normal exit cancels so the flight can play.
  let cupReveal: Animation | null = null
  const bookHero = (at: number) => {
    for (const el of document.querySelectorAll<HTMLElement>('[data-anim="hero"] .hero-line > span, [data-anim="hero"] .hero-fade'))
      for (const a of el.getAnimations()) if (a.playState !== "finished") a.startTime = at
  }
  let booked = false
  /** books the hero + cup at the deadline's beat, once. Called as soon as the browser has read the hero's
   *  HTML (watched below: the page's own "document ready" can come seconds later on a slow phone), or else at
   *  document ready, or at the latest when the deadline's curtain takes over. */
  const bookDeadline = () => {
    if (!backstop || booked || (lifted && !backstopStarted())) return
    const box = document.querySelector<HTMLElement>('[data-anim="hero-cup"] .hero-cup__canvas')
    if (!box) return // hero not on this page (yet)
    booked = true
    const at = backAt + (reduce ? 0 : backD * 0.45)
    bookHero(at)
    cupReveal = box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out", fill: "forwards" })
    cupReveal.startTime = at
  }
  // watch the page arrive; once the hero's last parts (its two late fades: the line and the buttons) are there,
  // book it. (No <script> inside the hero itself: React warns about those when it draws the page in the browser.)
  if (document.readyState === "loading" && typeof MutationObserver === "function") {
    const heroRead = () => document.querySelectorAll('[data-anim="hero"] .hero-fade--late').length >= 2
    const watch = new MutationObserver(() => {
      if (!heroRead()) return
      watch.disconnect()
      bookDeadline()
    })
    watch.observe(document.documentElement, { childList: true, subtree: true })
    domReady.then(() => watch.disconnect())
  }
  domReady.then(bookDeadline)
  let lifted = false


  quote.textContent = o.quotes[Math.floor(Math.random() * o.quotes.length)]

  // 1) letters drop in one by one and land with a squash (k = squash relative to the design's 14%)
  const k = m.letterSquash / 14
  letters.forEach((L, i) =>
    L.animate(
      reduce
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: `translateY(-${m.dropDistance}%) scale(.9,1.12)` },
            { opacity: 1, transform: `translateY(4%) scale(${n(1 + 0.12 * k)},${n(1 - 0.14 * k)})`, offset: 0.68 },
            { opacity: 1, transform: `translateY(-3%) scale(${n(1 - 0.03 * k)},${n(1 + 0.03 * k)})`, offset: 0.85 },
            { opacity: 1, transform: "none" },
          ],
      { duration: T(reduce ? 300 : m.letterDrop), delay: T(120 + i * m.letterStagger), easing: m.letterEasing, fill: "both" },
    ),
  )
  quote.animate(
    reduce ? [{ opacity: 0 }, { opacity: 0.82 }] : [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 0.82, transform: "none" }],
    { duration: T(500), delay: T(m.quoteDelay), easing: "ease-out", fill: "both" },
  )
  // progress line creeps towards 90% while waiting
  const barAnim = bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(.9)" }], {
    duration: readyCap,
    easing: "cubic-bezier(.2,.7,.3,1)",
    fill: "forwards",
  })
  // 2) once landed, they hop impatiently while we wait
  const waitT = setTimeout(() => {
    if (!reduce) pre.classList.add("is-waiting")
  }, T(120 + 3 * m.letterStagger + m.letterDrop))

  // 3) ready = fonts + hero images + cup, but never before minShow and never after readyCap
  const loaded = o.test
    ? wait(o.test.load * slow) // dev panel replay: pretend loading takes this long
    : domReady
      .then(() => new Promise((r) => requestAnimationFrame(r)))
      .then(() => {
        const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('[data-anim="hero"] img')).filter(
          (img) => img.loading !== "lazy",
        )
        return Promise.all([
          document.fonts ? document.fonts.ready : null,
          ...imgs.map((img) => img.decode().catch(() => {})),
        ])
      })
  Promise.race([Promise.all([loaded, wait(minShow)]), wait(readyCap)]).then(finish)

  function finish() {
    performance.mark("stay:preloader-ready")
    clearTimeout(waitT)
    // the deadline's curtain is already going up (this ran late): skip the rest of the show
    if (backstopStarted()) return lift()
    barAnim.pause()
    // from where the line is now: its eased progress x 0.9 (no style read, which would force a layout)
    const at = 0.9 * Number(barAnim.effect?.getComputedTiming().progress ?? 0)
    bar.animate([{ transform: `scaleX(${n(at)})` }, { transform: "scaleX(1)" }], {
      duration: T(220),
      easing: "ease-out",
      fill: "forwards",
    })
    // stop hopping smoothly: from wherever each letter is, ease back down
    const now = hs.map((h) => getComputedStyle(h).transform)
    pre.classList.remove("is-waiting")
    hs.forEach((h, i) => {
      if (now[i] !== "none") h.animate([{ transform: now[i] }, { transform: "none" }], { duration: T(180), easing: "ease-out" })
    })

    // 4) the full stop arrives late: the dot drops in with a little bounce (0, 1 or 2)...
    const fall = "cubic-bezier(.55,0,1,.45)"
    const rise = "cubic-bezier(0,.55,.45,1)"
    const from = `translateY(-${m.dotDropHeight}%)`
    const dotFrames: Keyframe[] =
      m.dotBounces <= 0
        ? [
            { opacity: 1, transform: from, easing: fall },
            { opacity: 1, transform: "translateY(0) scale(1.35,.7)", offset: 0.7, easing: "ease-out" },
            { opacity: 1, transform: "none" },
          ]
        : m.dotBounces === 1
          ? [
              { opacity: 1, transform: from, easing: fall },
              { opacity: 1, transform: "translateY(0) scale(1.35,.7)", offset: 0.46, easing: rise },
              { opacity: 1, transform: "translateY(-70%) scale(.92,1.1)", offset: 0.66, easing: fall },
              { opacity: 1, transform: "translateY(0) scale(1.15,.85)", offset: 0.84, easing: "ease-out" },
              { opacity: 1, transform: "none" },
            ]
          : [
              { opacity: 1, transform: from, easing: fall },
              { opacity: 1, transform: "translateY(0) scale(1.35,.7)", offset: 0.4, easing: rise },
              { opacity: 1, transform: "translateY(-70%) scale(.92,1.1)", offset: 0.56, easing: fall },
              { opacity: 1, transform: "translateY(0) scale(1.15,.85)", offset: 0.72, easing: rise },
              { opacity: 1, transform: "translateY(-25%) scale(.97,1.04)", offset: 0.82, easing: fall },
              { opacity: 1, transform: "translateY(0) scale(1.06,.95)", offset: 0.92, easing: "ease-out" },
              { opacity: 1, transform: "none" },
            ]
    const dotAnim = dot.animate(reduce ? [{ opacity: 0 }, { opacity: 1 }] : dotFrames, {
      duration: T(reduce ? 200 : m.dotDuration),
      fill: "both",
    })

    dotAnim.finished
      .catch(() => {})
      .then(() => {
        // ...and the whole word does one happy squish (q = squish relative to the design's 10%)
        const q = m.wordSquish / 10
        if (!reduce)
          hs.forEach((h, i) =>
            h.animate(
              [
                { transform: "none" },
                { transform: `scale(${n(1 + 0.08 * q)},${n(1 - 0.1 * q)})` },
                { transform: `translateY(${n(-6 * q)}%) scale(${n(1 - 0.03 * q)},${n(1 + 0.04 * q)})` },
                { transform: "none" },
              ],
              { duration: T(340), delay: T(i * 25), easing: "ease-out" },
            ),
          )
        // 5) lift the screen like a curtain and reveal the site
        setTimeout(lift, reduce ? 0 : T(90))
      })
  }

  function lift() {
    if (lifted) return
    lifted = true
    const D = T(reduce ? 300 : m.curtainDuration)
    const E = m.curtainEasing
    const opts: KeyframeAnimationOptions = { duration: D, easing: E, fill: "forwards" }
    // every exit animation is pinned to "now" on the page clock, so a busy first frame can't delay it
    const L = performance.now()
    const pin = (a: Animation) => {
      a.startTime = L
      return a
    }
    let exit: Animation
    const late = backstopStarted()
    if (late) {
      // the deadline's curtain is already up (or going up): the hero and cup were booked with it
      exit = backstop as Animation
      d.classList.add("preloader-late")
      bookDeadline() // if nothing booked it yet: the hero and cup appear now (their beat is already past)
    } else {
      backstop?.cancel()
      cupReveal?.cancel() // HeroCup plays the flight instead
      if (reduce) {
        exit = pin(pre.animate([{ opacity: 1 }, { opacity: 0 }], opts))
      } else {
        exit = pin(pre.animate([{ transform: "none" }, { transform: "translateY(-100%)" }], opts))
        // curved bottom edge: the flat sheet shrinks up while the half-ellipse under it grows,
        // so the sides lift first, like the reference's border-radius 0 0 50% 50% / 0 0 14vh 14vh
        // (the design's 14vh edge ↔ .865; deeper edge = the flat sheet shrinks further)
        pin(bg.animate([{ transform: "none" }, { transform: `scaleY(${n(1 - (m.curtainDepth * 0.135) / 14)})` }], opts))
        pin(edge.animate([{ transform: "scaleY(0)" }, { transform: "none" }], opts))
        ;[word, quote, track].forEach((el) =>
          pin(el.animate([{ transform: "none" }, { transform: "translateY(-30vh)", opacity: 0 }], opts)),
        )
      }
      if (hard) bookHero(L + (reduce ? 0 : D * 0.45))
    }
    // the hero starts its entrance while the curtain is lifting (same beat as the reference)
    setTimeout(() => {
      performance.mark("stay:preloader-done")
      dispatch("stay:preloader-done")
    }, reduce || late ? 0 : D * 0.45)
    exit.finished
      .catch(() => {})
      .then(() => {
        end()
        performance.mark("stay:preloader-end")
        // when the curtain was visually gone (the compositor finishes it on time even if this code ran late)
        const t = exit.effect?.getComputedTiming()
        const visual = Number(exit.startTime ?? 0) + Number(t?.endTime ?? 0)
        if (visual > 0) performance.mark("stay:preloader-visual-end", { startTime: Math.min(visual, performance.now()) })
        const secs = (performance.now() - t0) / 1000
        // the dev panel's "site visible at" readout listens for this
        dispatchEvent(new CustomEvent("stay:preloader-end", { detail: { secs, fast, slow, replay: !!o.test } }))
        if (o.log) console.info(`[stay.] preloader (${fast ? "fast" : "full"}): site fully visible ${secs.toFixed(2)} s after it appeared`)
      })
  }
}
