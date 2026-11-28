"use client"

import { useEffect, useRef, type RefObject } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js" // the GLB is meshopt-compressed

/**
 * The looping pour (public/models/stay_pour_animated_v6.glb): carafe pouring into a paper cup, steam rising.
 * - Plays the GLB's own PourLoop; materials are used as exported (glass transmission, foam, steam).
 * - Frames itself: the camera fits the model's bounds sampled across the whole loop, so the hand never leaves frame.
 * - `glow`: a radial gradient drawn as the scene background (inside three.js, so the glass refracts it).
 *   Its outer colour is the page colour behind the canvas, so the box edges disappear.
 * - `push`: a 0–1 value (read every frame) that moves the camera up to 13% closer.
 * - Mouse devices only: a tiny eased camera orbit toward the pointer (±4° sideways, ±2° up/down).
 *   No drag, no touch-action change, so the page scrolls normally on phones.
 * - Renders only while on screen; with reduced motion it shows one still frame mid-pour (no orbit, no push).
 */
export default function PourScene({
  src,
  onReady,
  className,
  glow,
  push,
}: {
  src: string
  onReady?: () => void
  className?: string
  glow?: { inner: string; mid: string; edge: string }
  push?: RefObject<number>
}) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = box.current
    if (!container) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block"
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.8
    const key = new THREE.DirectionalLight(0xfff1dc, 1.6)
    key.position.set(-2, 3, 3)
    const rim = new THREE.DirectionalLight(0xffffff, 1.2)
    rim.position.set(2, 1.5, -3)
    scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.15))

    // warm glow behind the pour: centre → middle → edge (edge = the section colour, so it blends in)
    let glowTexture: THREE.CanvasTexture | null = null
    if (glow) {
      const size = 512
      const c = document.createElement("canvas")
      c.width = c.height = size
      const ctx = c.getContext("2d")!
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
      g.addColorStop(0, glow.inner)
      g.addColorStop(0.42, glow.mid)
      g.addColorStop(1, glow.edge)
      ctx.fillStyle = g
      ctx.fillRect(0, 0, size, size)
      glowTexture = new THREE.CanvasTexture(c)
      glowTexture.colorSpace = THREE.SRGBColorSpace // sRGB backgrounds skip tone mapping, so the edge stays exact
      scene.background = glowTexture
    }

    // only used to prepare the glass pass's shader versions ahead of time (see compileAsync below)
    const warmTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })
    const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100)
    const holder = new THREE.Group()
    scene.add(holder)

    let mixer: THREE.AnimationMixer | null = null
    let fit = { center: new THREE.Vector3(), radius: 1 }
    let baseDist = 1
    let ready = false
    let visible = true
    let disposed = false
    const pointer = { x: 0, y: 0 }
    const view = { yaw: 0, pitch: 0, push: 0 } // eased values actually used by the camera

    const BASE_PITCH = Math.atan(0.18) // looks down on the cup a little (~10°)
    const MAX_YAW = THREE.MathUtils.degToRad(4)
    const MAX_PITCH = THREE.MathUtils.degToRad(2)
    const MAX_PUSH = 0.13 // up to 13% closer
    const dir = new THREE.Vector3()

    const placeCamera = () => {
      const el = BASE_PITCH + view.pitch
      dir.set(Math.sin(view.yaw) * Math.cos(el), Math.sin(el), Math.cos(view.yaw) * Math.cos(el))
      camera.position.copy(fit.center).addScaledVector(dir, baseDist * (1 - MAX_PUSH * view.push))
      camera.lookAt(fit.center)
    }

    const frameCamera = () => {
      const w = container.clientWidth || 1
      const h = container.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      // distance from the bounding sphere (vertical + horizontal); a bit under 1 because the sphere is roomier than the model
      const vFov = THREE.MathUtils.degToRad(camera.fov)
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect)
      baseDist = (fit.radius / Math.sin(Math.min(vFov, hFov) / 2)) * 0.86
      camera.near = baseDist / 50
      camera.far = baseDist * 10
      camera.updateProjectionMatrix()
      placeCamera()
    }

    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(src, (gltf) => {
      if (disposed) return
      const model = gltf.scene
      holder.add(model)
      model.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.frustumCulled = false // skinned / animated parts never pop out
      })

      mixer = new THREE.AnimationMixer(model)
      const clip = gltf.animations[0]
      if (clip) mixer.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity).play()

      // bounds over the whole loop (hand + carafe move), then centre the model on the origin
      const bounds = new THREE.Box3()
      const steps = clip ? 12 : 1
      for (let i = 0; i < steps; i++) {
        if (clip) mixer.setTime((clip.duration * i) / steps)
        model.updateMatrixWorld(true)
        bounds.union(new THREE.Box3().setFromObject(model, true))
      }
      const sphere = bounds.getBoundingSphere(new THREE.Sphere())
      model.position.sub(sphere.center)
      fit = { center: new THREE.Vector3(), radius: sphere.radius }
      // start mid-pour (also the still frame for reduced motion)
      if (clip) mixer.setTime(clip.duration * 0.45)

      frameCamera()
      Promise.all([
        renderer.compileAsync(scene, camera),
        (() => {
          renderer.setRenderTarget(warmTarget)
          const p = renderer.compileAsync(scene, camera)
          renderer.setRenderTarget(null)
          return p
        })(),
      ])
        .catch(() => {})
        .then(() => {
          if (disposed) return
          ready = true
          renderer.render(scene, camera)
          onReady?.()
        })
    })

    const timer = new THREE.Timer()
    const loop = (t: number) => {
      timer.update(t)
      const dt = Math.min(timer.getDelta(), 1 / 20)
      if (!ready) return
      mixer?.update(dt)
      // ease the camera toward the pointer orbit and the scroll push
      const e = 1 - Math.exp(-dt * 3)
      view.yaw += (pointer.x * MAX_YAW - view.yaw) * e
      view.pitch += (pointer.y * MAX_PITCH - view.pitch) * e
      view.push += (THREE.MathUtils.clamp(push?.current ?? 0, 0, 1) - view.push) * (1 - Math.exp(-dt * 5))
      placeCamera()
      renderer.render(scene, camera)
    }
    const setRunning = () => renderer.setAnimationLoop(!reduce && visible ? loop : null)
    setRunning()

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        setRunning()
      },
      { rootMargin: "100px" },
    )
    io.observe(container)

    const ro = new ResizeObserver(() => {
      frameCamera()
      if (ready) renderer.render(scene, camera)
    })
    ro.observe(container)

    // mouse orbit: measured from the model's centre across the whole window, so it reacts anywhere on the stage
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = container.getBoundingClientRect()
      pointer.x = THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1)
      pointer.y = THREE.MathUtils.clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1)
    }
    const onLeave = () => {
      pointer.x = 0
      pointer.y = 0
    }
    const orbit = finePointer && !reduce
    if (orbit) {
      window.addEventListener("pointermove", onMove, { passive: true })
      document.documentElement.addEventListener("pointerleave", onLeave)
    }

    return () => {
      disposed = true
      renderer.setAnimationLoop(null)
      io.disconnect()
      ro.disconnect()
      if (orbit) {
        window.removeEventListener("pointermove", onMove)
        document.documentElement.removeEventListener("pointerleave", onLeave)
      }
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
          m.dispose()
        }
      })
      glowTexture?.dispose()
      warmTarget.dispose()
      env.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [src, onReady, glow, push])

  return <div ref={box} className={className} style={{ width: "100%", height: "100%" }} />
}
