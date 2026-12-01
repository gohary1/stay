"use client"

import { useEffect, useRef, type RefObject } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js" // the GLB is meshopt-compressed
import { adaptivePixelRatio, loadBakedLighting, startMeshoptWorkers } from "./stay-cup-scene"
import {
  bezier,
  clamp01,
  curveOf,
  lerp,
  v60Shots,
  wordColors,
  filmBandAt,
  type FilmLook,
  type V60FilmTuning,
} from "@/components/home/v60-film"

/** what the film (V60Film.tsx) calls every frame: p = film position 0..chapters, dt = seconds since the last frame */
export type FilmSceneHandle = { frame: (p: number, dt: number) => void }

/**
 * The 3D chapter film (public/models/stay_pour_animated_v6.glb), ported from the prototype.
 * - The camera flies through the five shots in v60-film.ts. The model stays exactly where it is in
 *   the file (the shots depend on those positions).
 * - The giant words + warm glow are drawn on a canvas used as scene.background, so the glass
 *   carafe refracts them (HTML behind the canvas would not show through the glass).
 * - The background is redrawn only when something visible changed.
 * - It never runs its own loop: V60Film calls frame() while the section is on screen.
 * - `still` (reduced motion): one frame of the wide "wait" shot mid-pour, no lean; re-drawn only on resize.
 * - It gets itself ready in small steps (download, read the model, set it up, prepare the shaders, hand each
 *   texture to the graphics card, draw one hidden frame), each one at a quiet moment: when the browser is idle
 *   and nobody is scrolling, so preparing before the visitor arrives never makes the page stutter. Once
 *   `urgent` is true (the section is close), the steps stop waiting.
 * - Sharpness: the screen's pixel ratio up to 2, stepped down automatically if frames get slow
 *   (adaptivePixelRatio in stay-cup-scene.js, shared with the cup).
 */
export default function V60FilmScene({
  src,
  words,
  tuning,
  still,
  urgent,
  onReady,
  onError,
}: {
  src: string
  words: readonly string[]
  tuning: RefObject<V60FilmTuning>
  still: boolean
  /** true once the section is close: preparation steps stop waiting for quiet moments */
  urgent: RefObject<boolean>
  onReady: (handle: FilmSceneHandle) => void
  onError?: () => void
}) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = box.current
    if (!container) return
    const count = words.length

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    const ratio = adaptivePixelRatio(renderer, { max: 2, minFps: 50 })
    if ("transmissionResolutionScale" in renderer) renderer.transmissionResolutionScale = 0.6
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block"
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    // lighting: the same baked "room" light as the cup (public/lighting, npm run bake:lighting) instead of
    // building it here, which compiled several big shaders at once (a long freeze on phones); built here only
    // if the file can't be loaded
    let pmrem: THREE.PMREMGenerator | null = null
    let env: THREE.Texture | null = null
    let bakedLight: THREE.WebGLRenderTarget | null = null
    const lightReady = loadBakedLighting(renderer, "/lighting/room-light.bin").then(
      (rt: THREE.WebGLRenderTarget) => {
        if (disposed) return rt.dispose()
        bakedLight = rt
        scene.environment = rt.texture
      },
      () => {
        if (disposed) return
        pmrem = new THREE.PMREMGenerator(renderer)
        env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
        scene.environment = env
      },
    )
    const key = new THREE.DirectionalLight(0xfff0dc, 1.0)
    key.position.set(-0.6, 0.9, 1.0)
    const rim = new THREE.DirectionalLight(0xffe2c0, 0.7)
    rim.position.set(0.5, 0.4, -1.0)
    scene.add(key, rim)
    const camera = new THREE.PerspectiveCamera(28, 1, 0.005, 10)

    // ---------------------------------------------------------------- background: glow + giant words
    const bgc = document.createElement("canvas")
    const bx = bgc.getContext("2d")!
    const bgTex = new THREE.CanvasTexture(bgc)
    bgTex.colorSpace = THREE.SRGBColorSpace
    scene.background = bgTex
    let bgW = 1024
    let bgH = 1024
    let lastKey = ""
    let fontsReady = false
    let wordX: number[] = []
    let wordsW = 0

    // next/font/local gives Sour Gummy a generated family name; read it from the CSS variable it sets
    const family =
      getComputedStyle(document.documentElement).getPropertyValue("--font-sour-gummy").trim() || '"Sour Gummy"'

    const wordText = (w: string, t: FilmLook) =>
      t.wordCase === "UPPERCASE" ? w.toUpperCase() : t.wordCase === "Capitalised" ? w[0].toUpperCase() + w.slice(1) : w
    const setWordFont = (t: FilmLook) => {
      bx.font = `${t.wordWeight} ${Math.round(bgH * t.wordSize)}px ${family}`
      if ("letterSpacing" in bx) bx.letterSpacing = `${(t.wordSpacing * bgH * t.wordSize).toFixed(1)}px`
    }
    const measureWords = (t: FilmLook) => {
      setWordFont(t)
      const gap = bgH * t.wordGap
      let x = 0
      wordX = []
      for (const w of words) {
        const width = bx.measureText(wordText(w, t)).width
        wordX.push(x + width / 2)
        x += width + gap
      }
      wordsW = x
    }

    const drawBg = (chf: number, glow: number, t: FilmLook) => {
      const w = bgW
      const h = bgH
      bx.fillStyle = "#3A1914" // roast
      bx.fillRect(0, 0, w, h)
      // giant words, centred on the current chapter
      if (fontsReady) {
        const i = Math.max(0, Math.min(count - 1, chf))
        const i0 = Math.floor(i)
        const f = i - i0
        const i1 = Math.min(count - 1, i0 + 1)
        measureWords(t)
        const along = lerp(wordX[i0], wordX[i1], f)
        // 'left' = words move left as you scroll; 'right' = the row runs backwards
        const slid = along * t.wordSlide + wordX[0] * (1 - t.wordSlide)
        const centre = t.wordDir === "left" ? slid : wordsW - slid
        const [r, g, b] = wordColors[t.wordColor]
        bx.save()
        setWordFont(t)
        bx.textBaseline = "middle"
        if (t.wordBlur > 0) bx.filter = `blur(${(t.wordBlur * bgH) / 900}px)`
        bx.lineWidth = Math.max(1, (t.wordStroke * bgH) / 1000)
        bx.lineJoin = "round"
        bx.strokeStyle = `rgba(${r},${g},${b},${t.wordOpacity})`
        bx.fillStyle = `rgba(${r},${g},${b},${t.wordStyle === "outline" ? 0 : t.wordFill})`
        const list = t.wordDir === "left" ? words : [...words].reverse()
        let x = w / 2 - centre
        for (const word of list) {
          const text = wordText(word, t)
          if (t.wordStyle !== "outline") bx.fillText(text, x, h * t.wordY)
          if (t.wordStyle !== "filled") bx.strokeText(text, x, h * t.wordY)
          x += bx.measureText(text).width + h * t.wordGap
        }
        bx.restore()
      }
      // warm glow behind the model
      const g = clamp01(glow * t.glow)
      const radius = Math.min(w, h) * lerp(0.42, 0.62, g)
      const gr = bx.createRadialGradient(w / 2, h * 0.55, 4, w / 2, h * 0.55, radius)
      gr.addColorStop(0, `rgba(201,146,90,${0.9 * g})`)
      gr.addColorStop(0.45, `rgba(122,74,42,${0.75 * g})`)
      gr.addColorStop(1, "rgba(58,25,20,0)")
      bx.fillStyle = gr
      bx.fillRect(0, 0, w, h)
      bgTex.needsUpdate = true
    }
    const wordKey = (t: FilmLook) =>
      [t.wordSlide, t.wordOpacity, t.wordSize, t.wordY, t.wordStroke, t.wordGap, t.wordSpacing, t.wordFill, t.wordBlur,
        t.wordWeight, t.wordStyle, t.wordColor, t.wordCase, t.wordDir, t.glow].join("|")

    // ---------------------------------------------------------------- camera for a film position
    // each chapter = move from the previous shot for the first `moveShare`, then hold with a slow push-in
    const A = new THREE.Vector3()
    const B = new THREE.Vector3()
    const LA = new THREE.Vector3()
    const LB = new THREE.Vector3()
    const pourOf = (i: number, t: FilmLook) => (v60Shots[i].name === "pour" ? t.slowmo : v60Shots[i].pour)
    const shotAt = (pp: number, t: FilmLook) => {
      const c = Math.min(count - 1, Math.floor(pp))
      const f = pp - c
      const from = v60Shots[c]
      const to = v60Shots[c + 1]
      const e = bezier(clamp01(f / t.moveShare), curveOf(t.ease))
      const hold = clamp01((f - t.moveShare) / (1 - t.moveShare))
      A.fromArray(from.pos).lerp(B.fromArray(to.pos), e)
      LA.fromArray(from.look).lerp(LB.fromArray(to.look), e)
      A.lerp(LA, t.drift * hold) // gentle push towards the subject while holding
      return { pos: A, look: LA, fov: lerp(from.fov, to.fov, e), pour: lerp(pourOf(c, t), pourOf(c + 1, t), e), glow: lerp(from.glow, to.glow, e) }
    }

    // mouse lean (mouse only, so touch never changes anything)
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2
    }
    if (!still) window.addEventListener("pointermove", onMove, { passive: true })

    const tmp = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const side = new THREE.Vector3()
    let mixer: THREE.AnimationMixer | null = null
    let ready = false
    let disposed = false
    let lastP = still ? count - 1e-4 : 0
    let prepOnly = false

    const frame = (p: number, dt: number) => {
      if (!ready || disposed) return
      ratio.frame(dt > 0) // adaptive resolution: only frames of a running film count (dt 0 = a one-off redraw)
      lastP = p
      const t = tuning.current[filmBandAt(window.innerWidth)]
      const s = shotAt(Math.min(Math.max(p, 0), count - 1e-4), t)
      // portrait screens: zoom out so the subject still fits
      const portrait = camera.aspect < 0.85 ? Math.min(1.6, 0.85 / camera.aspect) : 1
      const me = 1 - Math.exp(-dt * 3)
      mouse.x += (mouse.tx - mouse.x) * me
      mouse.y += (mouse.ty - mouse.y) * me
      tmp.copy(s.pos).sub(s.look)
      const dist = tmp.length()
      side.crossVectors(tmp, up).normalize()
      camera.position
        .copy(s.look)
        .addScaledVector(tmp.normalize(), dist * Math.sqrt(portrait))
        .addScaledVector(side, -mouse.x * 0.04 * dist * t.lean)
        .addScaledVector(up, mouse.y * 0.025 * dist * t.lean)
      camera.fov = s.fov * Math.min(1.35, portrait)
      camera.updateProjectionMatrix()
      camera.lookAt(s.look)
      if (mixer && !still) {
        mixer.timeScale = s.pour
        mixer.update(dt)
      }
      // background: only redraw when something visible changed
      const chf = Math.max(0, p - 0.5)
      const k = `${(chf * t.wordSlide).toFixed(3)}|${s.glow.toFixed(3)}|${bgW}x${bgH}|${fontsReady}|${wordKey(t)}`
      if (k !== lastKey) {
        drawBg(chf, s.glow, t)
        lastKey = k
      }
      if (prepOnly) return // getting ready: background drawn, nothing rendered yet
      renderer.render(scene, camera)
    }

    const resize = () => {
      const w = container.clientWidth || 1
      const h = container.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      bgW = 1024
      bgH = Math.round((1024 * h) / w)
      if (bgH > 2048) {
        bgH = 2048
        bgW = Math.round((2048 * w) / h)
      }
      bgc.width = bgW
      bgc.height = bgH
      lastKey = ""
      if (still) frame(lastP, 0)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    document.fonts
      .load(`800 100px ${family}`)
      .catch(() => {})
      .then(() => {
        fontsReady = true
        lastKey = ""
        if (still) frame(lastP, 0)
      })

    // ---------------------------------------------------------------- getting ready, a step at a time
    // each step waits until nobody has scrolled for 250 ms (a step never lands in the middle of a swipe), and then
    // for the browser's next idle moment, unless `urgent` (the section is close: no idle wait). Until the film is
    // ready, V60Film shows its still images, so there is no need to rush.
    let lastScroll = 0
    const onScrollMark = () => {
      lastScroll = performance.now()
    }
    window.addEventListener("scroll", onScrollMark, { passive: true })
    const quietStep = () =>
      new Promise<void>((resolve) => {
        const tryNow = () => {
          if (disposed) return
          if (performance.now() - lastScroll < 250) return void window.setTimeout(tryNow, 150)
          // close: no idle wait, but still one step per frame (the screen updates between steps)
          if (urgent.current)
            return void requestAnimationFrame(() => window.setTimeout(() => (performance.now() - lastScroll >= 250 ? resolve() : tryNow()), 0))
          if (typeof window.requestIdleCallback !== "function") return void window.setTimeout(tryNow, 50)
          window.requestIdleCallback(() => (performance.now() - lastScroll >= 250 ? resolve() : tryNow()), { timeout: 1500 })
        }
        tryNow()
      })

    // only used to prepare the glass pass's shader versions ahead of time (see compile below)
    const warmTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    ;(async () => {
      try {
        // 1. download (network only) and the lighting
        const res = await fetch(src)
        if (!res.ok) throw new Error(`film model: ${res.status}`)
        const data = await res.arrayBuffer()
        await lightReady
        // 2. read the model (one block of work: three.js builds every node and mesh)
        await quietStep()
        if (disposed) return
        startMeshoptWorkers() // unpacking the compressed model happens in background workers
        const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data, src.slice(0, src.lastIndexOf("/") + 1))
        if (disposed) return
        // 3. set it up: add it, animations (binding each clip is its own step)
        await quietStep()
        if (disposed) return
        const model = gltf.scene
        model.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) o.frustumCulled = false // animated parts never pop out
        })
        model.visible = false
        scene.add(model)
        const mx = new THREE.AnimationMixer(model)
        for (const clip of gltf.animations) {
          await quietStep()
          if (disposed) return
          mx.clipAction(clip).play()
        }
        // reduced motion: one still frame mid-pour
        if (still && gltf.animations[0]) mx.setTime(gltf.animations[0].duration * 0.45)
        else mx.update(0)
        mixer = mx

        // 4. prepare every shader version the first frame uses, all at once (the graphics card compiles them
        //    side by side, off the page's main thread): for the screen, for the off-screen image the glass draws
        //    first (no tone mapping there), and the glass's back faces in that pass (drawn back-side-only)
        await quietStep()
        if (disposed) return
        model.visible = true
        const textures = new Set<THREE.Texture>()
        const meshes: THREE.Mesh[] = []
        const twoSidedGlass = new Set<THREE.Material>()
        const matsOf = (mesh: THREE.Mesh) => (Array.isArray(mesh.material) ? mesh.material : [mesh.material])
        model.traverse((o) => {
          const mesh = o as THREE.Mesh
          if (!mesh.isMesh) return
          meshes.push(mesh)
          for (const m of matsOf(mesh)) {
            for (const v of Object.values(m)) if (v instanceof THREE.Texture) textures.add(v)
            if ((m as THREE.MeshPhysicalMaterial).transmission > 0 && m.side === THREE.DoubleSide) twoSidedGlass.add(m)
          }
        })
        const compile = (list: THREE.Mesh[], target: THREE.WebGLRenderTarget | null) => {
          renderer.setRenderTarget(target)
          for (const mesh of list) renderer.compile(mesh, camera, scene)
          renderer.setRenderTarget(null)
        }
        compile(meshes, null)
        await quietStep() // (each of the three batches is its own step)
        if (disposed) return
        compile(meshes, warmTarget)
        await quietStep()
        if (disposed) return
        for (const m of twoSidedGlass) m.side = THREE.BackSide
        compile(meshes.filter((mesh) => matsOf(mesh).some((m) => twoSidedGlass.has(m))), warmTarget)
        for (const m of twoSidedGlass) m.side = THREE.DoubleSide

        // 5. hand the textures to the graphics card, one per quiet moment (four are 2048 px: each one is a
        //    short block of work, all at once they froze the first frame)
        for (const tex of textures) {
          await quietStep()
          if (disposed) return
          renderer.initTexture(tex)
        }
        // 6. wait until the graphics card reports every shader ready
        type Program = { isReady: () => boolean } // three's WebGLProgram (isReady isn't in its type definitions)
        const allReady = () => (renderer.info.programs ?? []).every((p) => (p as unknown as Program).isReady())
        await new Promise<void>((resolve) => {
          const check = () => (disposed || allReady() ? resolve() : window.setTimeout(check, 10))
          check()
        })
        // 7. draw now, while nobody is looking, in three goes: the giant words onto their big canvas and that canvas
        //    to the graphics card; then a frame of only the background (prepares its shader); then a full frame (the
        //    glass's first off-screen pass). None of it happens when the visitor arrives.
        await quietStep()
        if (disposed) return
        ready = true
        prepOnly = true
        frame(lastP, 0)
        prepOnly = false
        renderer.initTexture(bgTex)
        await quietStep()
        if (disposed) return
        model.visible = false
        frame(lastP, 0)
        await quietStep()
        if (disposed) return
        model.visible = true
        frame(lastP, 0)
        onReady({ frame })
      } catch {
        if (!disposed) onError?.()
      }
    })()

    return () => {
      disposed = true
      window.removeEventListener("scroll", onScrollMark)
      ro.disconnect()
      window.removeEventListener("pointermove", onMove)
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
          m.dispose()
        }
      })
      bgTex.dispose()
      warmTarget.dispose()
      env?.dispose()
      pmrem?.dispose()
      bakedLight?.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [src, words, tuning, still, urgent, onReady, onError])

  return <div ref={box} style={{ width: "100%", height: "100%" }} />
}
