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

export type PreloaderOptions = {
  /** id of the overlay element */
  id: string
  /** id of the wrapper around the site (made inert while the overlay shows) */
  siteId: string
  /** localStorage key: set once the full preloader has played in this browser */
  key: string
  minShow: number
  readyCap: number
  /** repeat visits (files already cached): shorter waits and quicker motion */
  fast: { minShow: number; readyCap: number; speed: number }
  quotes: string[]
  /** print the total time to the console (dev only) */
  log: boolean
}

/**
 * Runs in <head>, before the first paint. The preloader shows on every full page load:
 * - `preloader-on` (locks scrolling) and `preloader-wait` (holds the hero entrance until the
 *   "stay:preloader-done" event). A 4 s timer clears both, in case anything breaks.
 * - Seen before in this browser → also `preloader-fast` (files are cached, so the quick version plays).
 */
export function preloaderHead(key: string) {
  const d = document.documentElement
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
  }, 4000)
}

/** Runs right after the overlay markup, so the letters start dropping on the first paint. */
export function preloaderEngine(o: PreloaderOptions) {
  const d = document.documentElement
  const found = document.getElementById(o.id)
  if (!found) return
  const pre: HTMLElement = found
  // repeat visit: everything below plays `speed` times as long (0.6 = 40% quicker)
  const fast = d.classList.contains("preloader-fast")
  const S = fast ? o.fast.speed : 1
  const T = (ms: number) => ms * S
  const minShow = fast ? o.fast.minShow : o.minShow
  const readyCap = fast ? o.fast.readyCap : o.readyCap

  const t0 = performance.now()
  performance.mark("stay:preloader-start")
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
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

  // the hero's cup says when it has loaded (components/home/HeroCup.tsx)
  const cup = new Promise<void>((r) => addEventListener("stay:cup-ready", () => r(), { once: true }))

  quote.textContent = o.quotes[Math.floor(Math.random() * o.quotes.length)]

  // 1) letters drop in one by one and land with a squash
  letters.forEach((L, i) =>
    L.animate(
      reduce
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 0, transform: "translateY(-90%) scale(.9,1.12)" },
            { opacity: 1, transform: "translateY(4%) scale(1.12,.86)", offset: 0.68 },
            { opacity: 1, transform: "translateY(-3%) scale(.97,1.03)", offset: 0.85 },
            { opacity: 1, transform: "none" },
          ],
      { duration: T(reduce ? 300 : 520), delay: T(120 + i * 110), easing: "cubic-bezier(.33,.75,.4,1)", fill: "both" },
    ),
  )
  quote.animate(
    reduce ? [{ opacity: 0 }, { opacity: 0.82 }] : [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 0.82, transform: "none" }],
    { duration: T(500), delay: T(650), easing: "ease-out", fill: "both" },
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
  }, T(120 + 3 * 110 + 520))

  // 3) ready = fonts + hero images + cup, but never before minShow and never after readyCap
  const loaded = domReady
    .then(() => new Promise((r) => requestAnimationFrame(r)))
    .then(() => {
      const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('[data-anim="hero"] img')).filter(
        (img) => img.loading !== "lazy",
      )
      return Promise.all([
        document.fonts ? document.fonts.ready : null,
        ...imgs.map((img) => img.decode().catch(() => {})),
        document.querySelector('[data-anim="hero-cup"]') ? cup : null,
      ])
    })
  Promise.race([Promise.all([loaded, wait(minShow)]), wait(readyCap)]).then(finish)

  function finish() {
    performance.mark("stay:preloader-ready")
    clearTimeout(waitT)
    barAnim.pause()
    bar.animate([{ transform: getComputedStyle(bar).transform }, { transform: "scaleX(1)" }], {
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

    // 4) the full stop arrives late: the dot drops in with a little bounce...
    const dotAnim = dot.animate(
      reduce
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { opacity: 1, transform: "translateY(-260%)", easing: "cubic-bezier(.55,0,1,.45)" },
            { opacity: 1, transform: "translateY(0) scale(1.35,.7)", offset: 0.46, easing: "cubic-bezier(0,.55,.45,1)" },
            { opacity: 1, transform: "translateY(-70%) scale(.92,1.1)", offset: 0.66, easing: "cubic-bezier(.55,0,1,.45)" },
            { opacity: 1, transform: "translateY(0) scale(1.15,.85)", offset: 0.84, easing: "ease-out" },
            { opacity: 1, transform: "none" },
          ],
      { duration: T(reduce ? 200 : 480), fill: "both" },
    )

    dotAnim.finished
      .catch(() => {})
      .then(() => {
        // ...and the whole word does one happy squish
        if (!reduce)
          hs.forEach((h, i) =>
            h.animate(
              [{ transform: "none" }, { transform: "scale(1.08,.9)" }, { transform: "translateY(-6%) scale(.97,1.04)" }, { transform: "none" }],
              { duration: T(340), delay: T(i * 25), easing: "ease-out" },
            ),
          )
        // 5) lift the screen like a curtain and reveal the site
        setTimeout(lift, reduce ? 0 : T(90))
      })
  }

  function lift() {
    const D = T(reduce ? 300 : 650)
    const E = "cubic-bezier(.76,0,.24,1)"
    const opts: KeyframeAnimationOptions = { duration: D, easing: E, fill: "forwards" }
    let exit: Animation
    if (reduce) {
      exit = pre.animate([{ opacity: 1 }, { opacity: 0 }], opts)
    } else {
      exit = pre.animate([{ transform: "none" }, { transform: "translateY(-100%)" }], opts)
      // curved bottom edge: the flat sheet shrinks up while the half-ellipse under it grows,
      // so the sides lift first, like the reference's border-radius 0 0 50% 50% / 0 0 14vh 14vh
      bg.animate([{ transform: "none" }, { transform: "scaleY(.865)" }], opts)
      edge.animate([{ transform: "scaleY(0)" }, { transform: "none" }], opts)
      ;[word, quote, track].forEach((el) =>
        el.animate([{ transform: "none" }, { transform: "translateY(-30vh)", opacity: 0 }], opts),
      )
    }
    // the hero starts its entrance while the curtain is lifting (same beat as the reference)
    setTimeout(() => {
      performance.mark("stay:preloader-done")
      dispatch("stay:preloader-done")
    }, reduce ? 0 : D * 0.45)
    exit.finished
      .catch(() => {})
      .then(() => {
        end()
        performance.mark("stay:preloader-end")
        if (o.log)
          console.info(`[stay.] preloader (${fast ? "fast" : "full"}): site fully visible ${((performance.now() - t0) / 1000).toFixed(2)} s after it appeared`)
      })
  }
}
