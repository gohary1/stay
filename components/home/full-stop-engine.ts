/**
 * The engine behind "the full stop finds its home" (FullStopLine.tsx mounts it).
 * Ported from the tested prototype (full-stop-line-reference.html, "fullstop" shape only).
 *
 * - build(): measures the three sections + the period and makes all the SVG shapes. Only runs when
 *   the area changes size (debounced), when the tuning changes, and once the real font has loaded.
 * - frame(): runs every animation frame while the area is on screen. It only moves the strokes'
 *   dash offsets, the dot, the giant word's fade/blur and the text reveals (opacity + transform).
 * - Colour swap: the drawing is defined once (in <defs>) and shown twice with <use>: roast ink
 *   masked off the dark band, cream ink clipped to the band. Exact brand colours, no blend modes.
 * - Positions are measured from the layout (offsetTop/Left), so entrance animations that move things
 *   with transforms (the headline rising, the section fade-ins) never shift the line.
 * Numbers: components/home/full-stop-line.ts.
 */

import house from "@/lib/house-strokes.json"
import { penOrder, poly, routeKeyAt, smooth, type FullStopTuning, type Pt, type RouteSection } from "./full-stop-line"

const NS = "http://www.w3.org/2000/svg"
/** the traced house: strokes in the logo's own pixel coordinates, the house's box [x, y, w, h], line thickness */
const HOUSE = house as unknown as { box: [number, number, number, number]; thick: number; strokes: Pt[][] }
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
export type EditInfo = {
  routeKey: "route" | "phoneRoute"
  /** the route's points in px, inside the area */
  routePx: Pt[]
  /** the start (the period) and the end (the house's corner): not draggable */
  fixedPx: Pt[]
  secs: Record<RouteSection, Box> & { W: number }
}

export type FullStopEls = {
  /** the wrapper around the three sections (position: relative) */
  root: HTMLElement
  svg: SVGSVGElement
  hero: HTMLElement
  band: HTMLElement
  next: HTMLElement
  /** the span around the headline's period */
  stop: HTMLElement
  /** the "why stay" sentence (its words are [data-fsl-w]) */
  story: HTMLElement | null
  /** "the ones people come back for." (its letters are [data-fsl-l]) */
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

type Path = { el: SVGPathElement; len: number; last: number }
type Seg = { paths: Path[]; len: number; progress: number }

export function createFullStopLine(els: FullStopEls, initial: FullStopTuning) {
  const { root, svg, hero, band, next, stop, story, heading } = els
  let T = initial
  const mq = matchMedia("(prefers-reduced-motion: reduce)")
  // next/font/local gives Sour Gummy a generated family name; read it from the CSS variable it sets
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-sour-gummy").trim() || '"Sour Gummy"'
  const words = story ? Array.from(story.querySelectorAll<HTMLElement>("[data-fsl-w]")) : []
  const letters = heading ? Array.from(heading.querySelectorAll<HTMLElement>("[data-fsl-l]")) : []

  // built geometry
  let built = false
  let segs: Seg[] = []
  let total = 1
  let glows: SVGEllipseElement[] = []
  let dot: SVGCircleElement | null = null
  let dotR = 6
  let knob: Pt = [0, 0]
  let start: Pt = [0, 0]
  let nextY = 0
  let wordG: SVGGElement | null = null
  let blur: SVGFEGaussianBlurElement | null = null
  let wordY = 0
  let info: EditInfo | null = null

  // live state
  let shown = 0
  let introStart = performance.now()
  let lastNow = performance.now()
  let lastScroll = -1
  let snap = true // the first frame (and after a jump / coming back on screen) shows the right state at once
  let raf = 0
  let visible = false
  let fontsReady = false
  let destroyed = false
  let editing = false
  let onBuild: ((i: EditInfo) => void) | null = null
  // last written values, so a frame only touches what changed
  let lastOff: boolean | null = null
  let lastDone: boolean | null = null
  let lastDot = ""
  let lastWord = ""
  let lastWords = -1
  let lastLetters = -1

  const mk = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) => {
    const e = document.createElementNS(NS, tag)
    for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, String(v))
    return e
  }
  const pathsFor = (parent: SVGElement, ds: string[], width: number, opacity: number): Seg => {
    const paths = ds.map((d) => {
      const el = mk("path", {
        d,
        fill: "none",
        stroke: "currentColor",
        "stroke-width": width,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        "stroke-opacity": opacity,
      })
      parent.appendChild(el)
      const len = el.getTotalLength()
      el.style.strokeDasharray = `${len} ${len + 2}`
      el.style.strokeDashoffset = String(len)
      return { el, len, last: len }
    })
    return { paths, len: paths.reduce((a, p) => a + p.len, 0), progress: 0 }
  }

  function build() {
    if (destroyed || !fontsReady) return
    svg.replaceChildren()
    glows = []
    dot = null
    wordG = null
    blur = null
    lastOff = lastDone = null
    lastDot = lastWord = ""
    const W = root.offsetWidth

    // room in the signatures section for the part of the house that hangs into it
    const [bx, by, bw, bh] = HOUSE.box
    const hw = Math.min(W * T.houseScale, T.houseMax)
    const sc = hw / bw
    root.style.setProperty("--fsl-nextpad", `calc(${Math.round(bh * sc * T.hang)}px + 10vh)`)

    const H = root.offsetHeight
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`)
    const hB = boxIn(hero, root)
    const bB = boxIn(band, root)
    const nB = boxIn(next, root)
    const st = boxIn(stop, root)
    nextY = nB.y
    const seam = bB.y + bB.h
    const k = W / 1280

    const defs = mk("defs", {})
    defs.innerHTML = `<clipPath id="fsl-dark"><rect x="-50" y="${bB.y}" width="${W + 100}" height="${bB.h}"/></clipPath>
      <mask id="fsl-light" maskUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 100}"><rect x="-50" y="-50" width="${W + 100}" height="${H + 100}" fill="#fff"/><rect x="-50" y="${bB.y}" width="${W + 100}" height="${bB.h}" fill="#000"/></mask>
      <radialGradient id="fsl-glow"><stop offset="0" style="stop-color:var(--color-caramel);stop-opacity:.9"/><stop offset="1" style="stop-color:var(--color-caramel);stop-opacity:0"/></radialGradient>
      <filter id="fsl-blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="0"/></filter>`
    svg.appendChild(defs)
    blur = defs.querySelector("feGaussianBlur")
    const g = mk("g", { id: "fsl-drawing" })
    defs.appendChild(g)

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
    const Tr = (p: Pt): Pt => [hx + (p[0] - bx) * sc, hy + (p[1] - by) * sc]

    // the period of "longer." is the pen
    const p0: Pt = [st.x + st.w * 0.5, st.y + st.h * 0.78]
    dotR = Math.max(4, st.w * 0.3) * T.dotSize
    // the house's bottom-left corner: where the line arrives
    let corner: Pt | null = null
    for (const s of HOUSE.strokes) for (const p of s) if (!corner || p[1] - p[0] * 0.4 > corner[1] - corner[0] * 0.4) corner = p
    const entry = Tr(corner!)
    const secs = { hero: hB, band: bB, next: nB, W }
    const routeKey = routeKeyAt(window.innerWidth)
    const routePx = T[routeKey].map((p): Pt => [p.x * W, secs[p.s].y + p.y * secs[p.s].h])
    const route: Pt[] = [p0, ...routePx, [entry[0] - 150 * k, entry[1] - 6], [entry[0] - 60 * k, entry[1] + 2], entry]
    info = { routeKey, routePx, fixedPx: [p0, entry], secs }

    // dev path editor: dashed preview of the whole route
    if (editing) svg.appendChild(mk("path", { d: smooth(route), fill: "none", stroke: "var(--color-caramel)", "stroke-width": 2, "stroke-dasharray": "6 6" }))

    // the glows sit under the strokes
    for (const [x, y, rx, ry] of GLOWS) {
      const c = Tr([x, y])
      const e = mk("ellipse", { cx: c[0], cy: c[1], rx: rx * 1.7 * sc, ry: ry * 1.7 * sc, fill: "url(#fsl-glow)" })
      e.style.opacity = "0"
      e.style.transition = "opacity .8s"
      g.appendChild(e)
      glows.push(e)
    }

    const line = pathsFor(g, [smooth(route)], T.lineWidth, T.lineOpacity)
    // pen order starts from the house point nearest to where the line arrives
    let first: Pt = HOUSE.strokes[0][0]
    let bd = Infinity
    for (const s of HOUSE.strokes)
      for (const p of s) {
        const q = Tr(p)
        const d = Math.hypot(q[0] - entry[0], q[1] - entry[1])
        if (d < bd) {
          bd = d
          first = p
        }
      }
    const houseSeg = pathsFor(
      g,
      penOrder(HOUSE.strokes, first).map((s) => poly(s.map(Tr))),
      HOUSE.thick * 0.8 * sc * T.houseThick,
      T.houseOpacity,
    )
    segs = [line, houseSeg]
    total = segs.reduce((a, s) => a + s.len, 0) || 1

    knob = Tr(KNOB)
    start = p0
    dot = mk("circle", { cx: p0[0], cy: p0[1], r: dotR, fill: "currentColor" })
    dot.style.opacity = "0"
    g.appendChild(dot)

    // colour swap: the same drawing twice
    const light = mk("use", { href: "#fsl-drawing" })
    light.style.color = "var(--color-roast)"
    if (T.swap) {
      light.setAttribute("mask", "url(#fsl-light)")
      const dark = mk("use", { href: "#fsl-drawing", "clip-path": "url(#fsl-dark)" })
      dark.style.color = "var(--color-cream)"
      svg.append(light, dark)
    } else svg.append(light)

    built = true
    // from now on the text reveals are driven from here (CSS only hides the letters under this class)
    root.classList.add("fsl-ready")
    onBuild?.(info)
    if (visible) loop()
  }

  /** draws the first t (0–1) of the whole drawing; returns the pen tip (or null) */
  function draw(t: number): DOMPoint | null {
    let tip: DOMPoint | null = null
    let left = t * total
    for (const sg of segs) {
      sg.progress = clamp01(left / sg.len)
      left -= sg.len
      let l2 = sg.progress * sg.len
      for (const p of sg.paths) {
        const d = clamp01(l2 / p.len)
        l2 -= p.len
        const off = Math.round(p.len * (1 - d) * 10) / 10
        if (off !== p.last) {
          p.el.style.strokeDashoffset = String(off)
          p.last = off
        }
        if (d > 0 && d < 1) tip = p.el.getPointAtLength(p.len * d)
      }
    }
    return tip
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
    lastScroll = sy

    // how far the drawing should be: 0 at the top of the page, 1 when the signatures' top is at `finish`
    const intro = reduce ? 1 : clamp01((now - introStart) / T.introMs)
    const endScroll = sy + rootTop + nextY - vh * T.finish
    const s = reduce ? 1 : clamp01(sy / Math.max(1, endScroll))
    const target = Math.max(easeOut(intro) * T.introShare, s > 0 ? T.introShare + s * (1 - T.introShare) : 0)
    if (snap || reduce) shown = target
    else shown += (target - shown) * (1 - Math.exp(-dt * T.follow))
    snap = false
    const t = Math.max(shown, easeOut(intro) * T.introShare)

    const tip = draw(t)
    const done = segs[segs.length - 1].progress >= 0.999
    if (done !== lastDone) {
      for (const e of glows) e.style.opacity = done ? "1" : "0"
      lastDone = done
    }
    // the real period hides once the pen leaves; scrolled back to the very top it comes back.
    // Reduced motion: the period always stays in the headline (the knob still sits on the finished door).
    const off = !reduce && t > 0.0015
    if (off !== lastOff) {
      stop.style.opacity = off ? "0" : ""
      lastOff = off
    }
    if (dot) {
      const showDot = off || done
      const p: Pt = done ? knob : tip ? [tip.x, tip.y] : start
      const key = `${showDot}|${p[0].toFixed(1)}|${p[1].toFixed(1)}|${done}`
      if (key !== lastDot) {
        dot.style.opacity = showDot ? "1" : "0"
        dot.setAttribute("cx", p[0].toFixed(1))
        dot.setAttribute("cy", p[1].toFixed(1))
        dot.setAttribute("r", String(done ? dotR * 0.8 : dotR))
        lastDot = key
      }
    }

    // the giant word's "focus" entrance: blur → sharp and fade in
    if (wordG) {
      const wp = reduce ? 1 : progressAt(rootTop + wordY, vh, T.wordStart, T.wordEnd)
      const op = (T.wordStrength * easeOut(wp)).toFixed(4)
      const b = ((1 - wp) * T.wordBlur).toFixed(1)
      const key = `${op}|${b}`
      if (key !== lastWord) {
        wordG.setAttribute("fill-opacity", op)
        blur?.setAttribute("stdDeviation", b)
        if (Number(b) > 0) wordG.setAttribute("filter", "url(#fsl-blur)")
        else wordG.removeAttribute("filter")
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

    if (visible) raf = requestAnimationFrame(frame)
  }

  function loop() {
    if (!raf && built && !destroyed) {
      lastNow = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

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

  const onJump = () => (snap = true)
  window.addEventListener("stay:jump", onJump)
  const onMotion = () => {
    lastWords = lastLetters = -1
    lastOff = lastDone = null
    lastDot = lastWord = ""
    snap = true
    loop()
  }
  mq.addEventListener("change", onMotion)

  // measure the word + the period only once the real font is in
  document.fonts
    .load(`800 100px ${family}`)
    .catch(() => {})
    .then(() => {
      fontsReady = true
      build()
    })

  let bt = 0
  return {
    /** the wrapper around the three sections (the dev path editor puts its handles in it) */
    root,
    /** new tuning (dev panel): rebuild shortly */
    set(t: FullStopTuning) {
      T = t
      lastWords = lastLetters = -1
      clearTimeout(bt)
      bt = window.setTimeout(build, 30)
    },
    rebuild: build,
    /** dev path editor: show the dashed preview, and hear about each build */
    setEditing(on: boolean, cb: ((i: EditInfo) => void) | null) {
      editing = on
      onBuild = cb
      build()
    },
    info: () => info,
    /** dev: back to the top, play the load part again */
    replay() {
      window.scrollTo({ top: 0, behavior: "instant" })
      introStart = performance.now()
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
      mq.removeEventListener("change", onMotion)
      stop.style.opacity = ""
      root.classList.remove("fsl-ready")
      for (const w of words) w.style.opacity = ""
      root.style.removeProperty("--fsl-nextpad")
      svg.replaceChildren()
    },
  }
}

export type FullStopEngine = ReturnType<typeof createFullStopLine>
