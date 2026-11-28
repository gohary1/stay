"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"

/**
 * The looping pour (public/models/stay_pour_animated_v6.glb): carafe pouring into a paper cup, steam rising.
 * - Plays the GLB's own PourLoop; materials are used as exported (glass transmission, foam, steam).
 * - Frames itself: the camera fits the model's bounds sampled across the whole loop, so the hand never leaves frame.
 * - Leans gently toward the pointer. No drag, no touch-action change, so the page scrolls normally on phones.
 * - Renders only while on screen; with reduced motion it shows one still frame mid-pour.
 */
export default function PourScene({
  src,
  onReady,
  className,
}: {
  src: string
  onReady?: () => void
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = box.current
    if (!container) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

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

    const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100)
    const lean = new THREE.Group() // pointer lean is applied here
    scene.add(lean)

    let mixer: THREE.AnimationMixer | null = null
    let fit = { center: new THREE.Vector3(), radius: 1 }
    let ready = false
    let visible = true
    let disposed = false
    const pointer = { x: 0, y: 0 }

    const frameCamera = () => {
      const w = container.clientWidth || 1
      const h = container.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      // distance so the bounding sphere fits both vertically and horizontally, plus a little air
      const vFov = THREE.MathUtils.degToRad(camera.fov)
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect)
      const dist = (fit.radius / Math.sin(Math.min(vFov, hFov) / 2)) * 1.02
      const dir = new THREE.Vector3(0, 0.18, 1).normalize()
      camera.position.copy(fit.center).addScaledVector(dir, dist)
      camera.near = dist / 50
      camera.far = dist * 10
      camera.lookAt(fit.center)
      camera.updateProjectionMatrix()
    }

    new GLTFLoader().load(src, (gltf) => {
      if (disposed) return
      const model = gltf.scene
      lean.add(model)
      model.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.frustumCulled = false // skinned / animated parts never pop out
      })

      mixer = new THREE.AnimationMixer(model)
      const clip = gltf.animations[0]
      if (clip) mixer.clipAction(clip).setLoop(THREE.LoopRepeat, Infinity).play()

      // bounds over the whole loop (hand + carafe move), then centre the model on the lean pivot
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
      ready = true
      renderer.render(scene, camera)
      onReady?.()
    })

    const timer = new THREE.Timer()
    const loop = (t: number) => {
      timer.update(t)
      const dt = Math.min(timer.getDelta(), 1 / 20)
      if (!ready) return
      mixer?.update(dt)
      // ease toward the pointer: a small yaw + pitch, never more than ~10°
      const e = 1 - Math.exp(-dt * 3)
      lean.rotation.y += (pointer.x * 0.18 - lean.rotation.y) * e
      lean.rotation.x += (pointer.y * 0.08 - lean.rotation.x) * e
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

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = container.getBoundingClientRect()
      pointer.x = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1)
      pointer.y = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1)
    }
    const onLeave = () => {
      pointer.x = 0
      pointer.y = 0
    }
    container.addEventListener("pointermove", onMove)
    container.addEventListener("pointerleave", onLeave)

    return () => {
      disposed = true
      renderer.setAnimationLoop(null)
      io.disconnect()
      ro.disconnect()
      container.removeEventListener("pointermove", onMove)
      container.removeEventListener("pointerleave", onLeave)
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        mesh.geometry.dispose()
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose()
          m.dispose()
        }
      })
      env.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [src, onReady])

  return <div ref={box} className={className} style={{ width: "100%", height: "100%" }} />
}
