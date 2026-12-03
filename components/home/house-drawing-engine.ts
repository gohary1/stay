/**
 * The engine behind the hand-drawn stay. house (HouseDrawing.tsx mounts it).
 *
 * - build(): measures the band + the signatures section and makes all the SVG shapes. Only runs when
 *   the area changes size (debounced), when the tuning changes, and once the real font has loaded.
 * - frame(): runs every animation frame while the area is on screen. It only moves the strokes'
 *   dash offsets, the glows' opacity, the giant word's fade/blur and the text reveals (opacity + transform).
 * - The house is scroll-scrubbed: it starts drawing when its top reaches `houseStart` of the screen and
 *   is finished when its middle reaches `houseEnd`; scrolling back up un-draws it. It glides (`follow`).
 * - Colour swap: the drawing is built once, then copied: roast ink masked off the dark band, cream ink clipped
 *   to the band. Exact brand colours, no blend modes. Two real copies, both updated every frame (`twins`), not
 *   <use>: iPhone Safari (WebKit, every browser on iOS) doesn't reliably update a <use> copy when the original's
 *   styles change, so the strokes never drew there while the lights still faded in.
 * - Positions are measured from the layout (offsetTop/Left), so entrance animations that move things
 *   with transforms (the section fade-ins) never shift the drawing.
 * Numbers: components/home/house-drawing.ts.
 */

import house from "@/lib/house-strokes.json"
import { houseSetAt, penOrder, poly, type HouseSetName, type HouseTuning, type Pt } from "./house-drawing"

const NS = "http://www.w3.org/2000/svg"
/** the traced house: strokes in the logo's own pixel coordinates, the house's box [x, y, w, h], line thickness */
const HOUSE = house as unknown as { box: [number, number, number, number]; thick: number; strokes: Pt[][] }
/** the window / door lights: when they start (share of the drawing done) and how they ease in and out */
const LIGHT_AT = 0.97
const LIGHT_IN = "opacity 1.6s cubic-bezier(0.42, 0, 0.58, 1)" // starts as the last lines go in, eases in gently
const LIGHT_OUT = "opacity 0.5s ease-out"

/** door knob (logo coords), and the window/door glows: [x, y, rx, ry] */
const KNOB: Pt = [424, 384]
const GLOWS = [
  [212, 338, 34, 28],
  [401, 206, 20, 28],
  [404, 362, 32, 52],
] as const

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export type Box = { x: number; y: number; w: number; h: number }

export type HouseEls = {
  /** the wrapper around the band + the signatures section (position: relative) */
  root: HTMLElement
  svg: SVGSVGElement
  band: HTMLElement
  /** the "why stay" sentence (its words are [data-house-w]) */
  story: HTMLElement | null
  /** "the ones people come back for." (its letters are [data-house-l]) */
  heading: HTMLElement | null
  /** the giant seam word */
  word: string
}

/** layout position of el inside root, ignoring transforms */
function boxIn(el: HTMLElement, root: HTMLElement): Box {
  let x = 0
  let y = 0
  let n: HTMLElement | null = el
  while (n && n !== root) {
    x += n.offsetLeft
    y += n.offsetTop
    n = n.offsetParent as HTMLElement | null
  }
  if (n !== root) {
    // root isn't on the chain (shouldn't happen: it's position: relative): fall back to the visual box
    const r = el.getBoundingClientRect()
    const rr = root.getBoundingClientRect()
    return { x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height }
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

/** last: the dash offset written last; on: whether the pen has reached this stroke yet */
type Path = { el: SVGPathElement; len: number; last: number; on: boolean; twin?: SVGElement }

export type HouseSets = Record<HouseSetName, HouseTuning>

export function createHouseDrawing(els: HouseEls, initial: HouseSets) {
  const { root, svg, band, story, heading } = els
  let sets = initial
  // the set for this screen (phone / laptop / desktop), picked again on every build
  let T = sets[houseSetAt(window.innerWidth)]
  const mq = matchMedia("(prefers-reduced-motion: reduce)")
  // next/font/local gives Sour Gummy a generated family name; read it from the CSS variable it sets
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-sour-gummy").trim() || '"Sour Gummy"'
  const words = story ? Array.from(story.querySelectorAll<HTMLElement>("[data-house-w]")) : []
  const letters = heading ? Array.from(heading.querySelectorAll<HTMLElement>("[data-house-l]")) : []

  // built geometry
  let built = false
  let paths: Path[] = []
  let total = 1
  /** the glows + the knob: fade in when the house is finished */
  let finals: SVGElement[] = []
  /** the house's top and height inside the area */
  let houseTop = 0
  let houseH = 0
  let wordG: SVGGElement | null = null
  let wordTwin: SVGElement | null = null
  let blur: SVGFEGaussianBlurElement | null = null
  let wordY = 0

  // live state
  let shown = 0
  let lastNow = performance.now()
  let lastScroll = -1
  let snap = true // the first frame (and after a jump / coming back on screen) shows the right state at once
  let raf = 0
  let visible = false
  let stillFrames = 0 // frames in a row where nothing changed: after a few, the loop rests until the next scroll
  let fontsReady = false
  let destroyed = false
  // last written values, so a frame only touches what changed
  let lastDone: boolean | null = null
  let lastWord = ""
  let lastWords = -1
  let lastLetters = -1

  const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
    const e = document.createElementNS(NS, tag)
    for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, String(v))
    return e
  }

  function build() {
    if (destroyed || !fontsReady) return
    T = sets[houseSetAt(window.innerWidth)]
    svg.replaceChildren()
    finals = []
    wordG = null
    wordTwin = null
    blur = null
    lastDone = null
    lastWord = ""
    const W = root.offsetWidth

    // room in the signatures section for the part of the house that hangs into it
    const [bx, by, bw, bh] = HOUSE.box
    const hw = Math.min(W * T.houseScale, T.houseMax)
    const sc = hw / bw
    root.style.setProperty("--house-nextpad", `calc(${Math.round(bh * sc * T.hang)}px + 10vh)`)

    const H = root.offsetHeight
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`)
    const bB = boxIn(band, root)
    const seam = bB.y + bB.h

    const defs = mk("defs", {})
    defs.innerHTML = `<clipPath id="hd-dark"><rect x="-50" y="${bB.y}" width="${W + 100}" height="${bB.h}"/></clipPath>
      <mask id="hd-light" maskUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 100}"><rect x="-50" y="-50" width="${W + 100}" height="${H + 100}" fill="#fff"/><rect x="-50" y="${bB.y}" width="${W + 100}" height="${bB.h}" fill="#000"/></mask>
      <radialGradient id="hd-glow"><stop offset="0" style="stop-color:var(--color-caramel);stop-opacity:.9"/><stop offset="1" style="stop-color:var(--color-caramel);stop-opacity:0"/></radialGradient>
      <filter id="hd-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="0"/></filter>`
    svg.appendChild(defs)
    blur = defs.querySelector("feGaussianBlur")
    const g = mk("g", {})

    // the giant seam word: one <text> per letter, placed where the whole word (with its spacing) puts them.
    // Measured here, and build() only runs once the real Sour Gummy has loaded, so the positions are right.
    if (T.wordStrength > 0 && els.word) {
      const fs = Math.min(W * T.wordSize, T.wordMax)
      wordY = bB.y + fs * 0.37 + T.wordShift
      const font = { "font-family": family, "font-weight": 800, "font-size": fs }
      const tmp = mk("text", { x: W / 2, y: wordY, "text-anchor": "middle", "letter-spacing": T.wordSpacing, ...font })
      tmp.textContent = els.word
      svg.appendChild(tmp)
      wordG = mk("g", { "fill-opacity": 0 })
      g.appendChild(wordG)
      Array.from(els.word).forEach((ch, i) => {
        if (ch === " ") return
        const t = mk("text", { x: tmp.getStartPositionOfChar(i).x, y: wordY, fill: "currentColor", ...font })
        t.textContent = ch
        wordG!.appendChild(t)
      })
      tmp.remove()
    }

    // the house, at the seam between the band and the signatures section
    const hx = W * T.houseX - hw / 2
    const hy = seam - bh * sc * (1 - T.hang)
    houseTop = hy
    houseH = bh * sc
    const Tr = (p: Pt): Pt => [hx + (p[0] - bx) * sc, hy + (p[1] - by) * sc]
    const fadeIn = (e: SVGElement) => {
      e.style.opacity = "0"
      e.style.transition = LIGHT_IN
      finals.push(e)
    }

    // the glows sit under the strokes
    if (T.glow) {
      for (const [x, y, rx, ry] of GLOWS) {
        const c = Tr([x, y])
        const e = mk("ellipse", { cx: c[0], cy: c[1], rx: rx * 1.7 * sc, ry: ry * 1.7 * sc, fill: "url(#hd-glow)" })
        fadeIn(e)
        g.appendChild(e)
      }
    }

    // pen order starts at the house's bottom-left corner
    let corner: Pt | null = null
    for (const s of HOUSE.strokes) for (const p of s) if (!corner || p[1] - p[0] * 0.4 > corner[1] - corner[0] * 0.4) corner = p
    const width = HOUSE.thick * 0.8 * sc * T.houseThick
    paths = penOrder(HOUSE.strokes, corner!).map((s) => {
      const el = mk("path", {
        d: poly(s.map(Tr)),
        fill: "none",
        stroke: "currentColor",
        "stroke-width": width,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-opacity": T.houseOpacity,
      })
      g.appendChild(el)
      const len = el.getTotalLength()
      el.style.strokeDasharray = `${len} ${len + 2}`
      el.style.strokeDashoffset = String(len)
      // hidden until the pen reaches it: an undrawn stroke would still show its round line end as a dot
      el.style.opacity = "0"
      return { el, len, last: len, on: false }
    })
    total = paths.reduce((a, p) => a + p.len, 0) || 1

    // the door knob (a dot, like in the logo)
    if (T.glow) {
      const k = Tr(KNOB)
      const knob = mk("circle", { cx: k[0], cy: k[1], r: HOUSE.thick * 0.8 * sc, fill: "currentColor", "fill-opacity": T.houseOpacity })
      fadeIn(knob)
      g.appendChild(knob)
    }

    // colour swap: the same drawing twice, as two real copies (not <use>: see the top of the file)
    g.style.color = "var(--color-roast)"
    if (T.swap) {
      g.setAttribute("mask", "url(#hd-light)")
      const dark = g.cloneNode(true) as SVGGElement
      dark.removeAttribute("mask")
      dark.setAttribute("clip-path", "url(#hd-dark)")
      dark.style.color = "var(--color-cream)"
      // pair every element with its copy (same order in both trees), so each frame updates both
      const a = g.querySelectorAll("*"), b = dark.querySelectorAll("*")
      const twin = new Map<Element, SVGElement>()
      a.forEach((e, i) => twin.set(e, b[i] as SVGElement))
      for (const p of paths) p.twin = twin.get(p.el)
      finals = finals.flatMap((e) => [e, twin.get(e)!])
      if (wordG) wordTwin = twin.get(wordG) ?? null
      svg.append(g, dark)
    } else svg.append(g)

    built = true
    // from now on the text reveals are driven from here (CSS only hides the letters under this class)
    root.classList.add("house-ready")
    snap = true
    if (visible) loop()
  }

  /** draws the first t (0–1) of the house */
  function draw(t: number) {
    let left = t * total
    for (const p of paths) {
      const d = clamp01(left / p.len)
      left -= p.len
      // not reached: exactly the full length (a rounded offset leaves a sliver whose round ends show as a dot)
      const on = d > 0
      const off = on ? Math.round(p.len * (1 - d) * 10) / 10 : p.len
      if (on !== p.on) {
        p.el.style.opacity = on ? "" : "0"
        if (p.twin) p.twin.style.opacity = on ? "" : "0"
        p.on = on
      }
      if (off !== p.last) {
        p.el.style.strokeDashoffset = String(off)
        if (p.twin) p.twin.style.strokeDashoffset = String(off)
        p.last = off
      }
    }
  }

  /** 0 → 1 as el moves from `from` to `to` (shares of the screen height) */
  const progressAt = (top: number, vh: number, from: number, to: number) => clamp01((vh * from - top) / (vh * (from - to) || 1))

  function frame(now: number) {
    raf = 0
    if (!built || destroyed) return
    const reduce = mq.matches
    const dt = Math.min(0.05, (now - lastNow) / 1000)
    lastNow = now
    // read everything first
    const vh = window.innerHeight
    const sy = window.scrollY
    const rootTop = root.getBoundingClientRect().top
    const storyTop = story?.getBoundingClientRect().top ?? 0
    const headTop = heading?.getBoundingClientRect().top ?? 0
    // a big jump in one frame (a #link, the nav curtain): show where we landed, don't draw it on
    if (lastScroll >= 0 && Math.abs(sy - lastScroll) > vh * 1.5) snap = true
    const scrolled = sy !== lastScroll
    lastScroll = sy

    // 0 when the house's top is at houseStart of the screen, 1 when its middle is at houseEnd
    const top = rootTop + houseTop
    const span = vh * (T.houseStart - T.houseEnd) + houseH / 2
    const target = reduce ? 1 : clamp01((vh * T.houseStart - top) / Math.max(1, span))
    if (snap || reduce) shown = target
    else {
      shown += (target - shown) * (1 - Math.exp(-dt * T.follow))
      if (Math.abs(target - shown) < 0.0005) shown = target
    }
    snap = false

    draw(shown)
    // the lights start to come on a little before the last stroke ends, and ease in slowly;
    // scrolling back up they go out quicker
    const done = shown >= LIGHT_AT
    if (done !== lastDone) {
      for (const e of finals) {
        e.style.transition = done ? LIGHT_IN : LIGHT_OUT
        e.style.opacity = done ? "1" : "0"
      }
      lastDone = done
    }

    // the giant word's "focus" entrance: blur → sharp and fade in
    if (wordG) {
      const wp = reduce ? 1 : progressAt(rootTop + wordY, vh, T.wordStart, T.wordEnd)
      const op = (T.wordStrength * easeOut(wp)).toFixed(4)
      const b = ((1 - wp) * T.wordBlur).toFixed(1)
      const key = `${op}|${b}`
      if (key !== lastWord) {
        blur?.setAttribute("stdDeviation", b)
        for (const w of wordTwin ? [wordG, wordTwin] : [wordG]) {
          w.setAttribute("fill-opacity", op)
          if (Number(b) > 0) w.setAttribute("filter", "url(#hd-blur)")
          else w.removeAttribute("filter")
        }
        lastWord = key
      }
    }

    // the story fills word by word, the signatures title builds letter by letter
    if (words.length) {
      const n = reduce ? words.length : Math.ceil(progressAt(storyTop, vh, T.fillStart, T.fillEnd) * words.length - 1e-9)
      if (n !== lastWords) {
        words.forEach((w, i) => (w.style.opacity = i < n ? "1" : String(T.dim)))
        lastWords = n
      }
    }
    if (letters.length) {
      const n = reduce ? letters.length : Math.ceil(progressAt(headTop, vh, T.letterStart, T.letterEnd) * letters.length - 1e-9)
      if (n !== lastLetters) {
        letters.forEach((l, i) => l.classList.toggle("is-on", i < n))
        lastLetters = n
      }
    }

    // everything here follows the scroll position: once the page is still and the drawing has caught up,
    // stop asking for frames (it measured 3 boxes every frame before, even with nothing moving).
    // Any scroll / resize / jump starts it again (wake below).
    stillFrames = !scrolled && shown === target ? stillFrames + 1 : 0
    if (visible && stillFrames < 5) raf = requestAnimationFrame(frame)
  }

  function loop() {
    stillFrames = 0
    if (!raf && built && !destroyed) {
      lastNow = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }
  const wake = () => {
    if (visible) loop()
  }
  window.addEventListener("scroll", wake, { passive: true })
  window.addEventListener("resize", wake, { passive: true })

  // pause while the whole area is off screen; coming back, show the right state straight away
  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting
      if (visible) {
        snap = true
        loop()
      } else {
        cancelAnimationFrame(raf)
        raf = 0
      }
    },
    { rootMargin: "10% 0px" },
  )
  io.observe(root)

  // rebuild only when the area changes size (window resize, the announcement bar closing, images loading…)
  let rt = 0
  let lastSize = ""
  const ro = new ResizeObserver(() => {
    const size = `${root.offsetWidth}x${root.offsetHeight}`
    if (size === lastSize) return
    lastSize = size
    clearTimeout(rt)
    rt = window.setTimeout(build, 150)
  })
  ro.observe(root)

  const onJump = () => {
    snap = true
    wake()
  }
  window.addEventListener("stay:jump", onJump)
  const onMotion = () => {
    lastWords = lastLetters = -1
    lastDone = null
    lastWord = ""
    snap = true
    loop()
  }
  mq.addEventListener("change", onMotion)

  // measure the word only once the real font is in
  document.fonts
    .load(`800 100px ${family}`)
    .catch(() => {})
    .then(() => {
      fontsReady = true
      build()
    })

  let bt = 0
  return {
    /** new tuning (dev panel): all three sets; rebuild shortly */
    set(s: HouseSets) {
      sets = s
      lastWords = lastLetters = -1
      clearTimeout(bt)
      bt = window.setTimeout(build, 30)
    },
    /** dev: scroll to just before the house starts drawing */
    replay() {
      const top = window.scrollY + root.getBoundingClientRect().top + houseTop
      window.scrollTo({ top: Math.max(0, top - window.innerHeight), behavior: "instant" })
      shown = 0
      snap = true
      loop()
    },
    destroy() {
      destroyed = true
      cancelAnimationFrame(raf)
      clearTimeout(rt)
      clearTimeout(bt)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("stay:jump", onJump)
      window.removeEventListener("scroll", wake)
      window.removeEventListener("resize", wake)
      mq.removeEventListener("change", onMotion)
      root.classList.remove("house-ready")
      for (const w of words) w.style.opacity = ""
      root.style.removeProperty("--house-nextpad")
      svg.replaceChildren()
    },
  }
}

export type HouseEngine = ReturnType<typeof createHouseDrawing>
