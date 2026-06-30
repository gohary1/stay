"use client"

import { useEffect, useRef } from "react"
import type { Group, Mesh } from "three"
import { useGSAP, gsap } from "@/lib/gsap"

// ─── Tune these to taste ────────────────────────────────────────────────────────
// Number of full Y-axis rotations the rock makes rolling in (and out on reverse).
const ROLL_ROTATIONS = 1

// After releasing a drag, how fast the spin decays each frame.
// 0.90 = stops quickly, 0.97 = coasts for a long time. Range: 0–1.
const INERTIA_DECAY = 0.94

// Radians of Y-axis rotation per pixel dragged.
const DRAG_SENSITIVITY = 0.012

// Slow background auto-rotate speed (radians per frame) when idle.
const AUTO_ROTATE_SPEED = 0.004
// ────────────────────────────────────────────────────────────────────────────────

export default function CTASection() {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const headlineRef = useRef<HTMLDivElement>(null)
  const rockGroupRef = useRef<HTMLDivElement>(null)
  const animFrameRef = useRef<number>(0)

  const rockSceneRef = useRef<Group | null>(null)
  const scrollRotRef = useRef(0)  // X-axis — scroll-driven roll
  const userRotRef = useRef(0)    // Y-axis — drag + auto-rotate

  useEffect(() => {
    if (!canvasRef.current) return

    let running = true

    const initThree = async () => {
      const THREE = await import("three")
      const { GLTFLoader, DRACOLoader } = await import("three-stdlib")

      const canvas = canvasRef.current!

      // Internal render resolution — independent of CSS display size.
      // Large enough that scaling the rock up won't clip at canvas edges.
      const W = 500
      const H = 500

      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      // false = don't override canvas CSS size; CSS on the element controls display size
      renderer.setSize(W, H, false)
      renderer.setClearColor(0x000000, 0)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.15
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap

      const scene = new THREE.Scene()

      // Camera pulled back far enough that a rock scaled to ~9 world units fits without clipping
      const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 100)
      camera.position.set(0, 0, 11)

      scene.add(new THREE.AmbientLight(0xffffff, 0.4))

      const keyLight = new THREE.DirectionalLight(0xfff4e0, 4.2)
      keyLight.position.set(3, 4, 3)
      keyLight.castShadow = true
      keyLight.shadow.mapSize.set(2048, 2048)
      keyLight.shadow.camera.near = 0.1
      keyLight.shadow.camera.far = 20
      keyLight.shadow.bias = -0.0005
      scene.add(keyLight)

      const fillLight = new THREE.DirectionalLight(0xd0e8ff, 1.5)
      fillLight.position.set(-4, 1, 2)
      scene.add(fillLight)

      const rimLight = new THREE.DirectionalLight(0xffffff, 2.4)
      rimLight.position.set(0, -2, -5)
      scene.add(rimLight)

      const draco = new DRACOLoader()
      draco.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/")

      const loader = new GLTFLoader()
      loader.setDRACOLoader(draco)
      loader.load(
        "/assets/rockPodium.glb",
        (gltf) => {
          const rock = gltf.scene

          rock.traverse((child) => {
            if ((child as Mesh).isMesh) {
              child.castShadow = true
              child.receiveShadow = true
            }
          })

          scene.add(rock)

          const box = new THREE.Box3().setFromObject(rock)
          const size = new THREE.Vector3()
          box.getSize(size)
          const maxDim = Math.max(size.x, size.y, size.z)
          rock.scale.setScalar(9.0 / maxDim) // ← increase this number to make the rock bigger

          const box2 = new THREE.Box3().setFromObject(rock)
          const center = new THREE.Vector3()
          box2.getCenter(center)
          rock.position.sub(center)

          rockSceneRef.current = rock
        },
        undefined,
        (err) => console.error("GLB load error:", err)
      )

      // Drag + inertia — Y axis (horizontal spin)
      let isDragging = false
      let prevX = 0
      let velocity = 0

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true
        prevX = e.clientX
        velocity = 0
        canvas.setPointerCapture(e.pointerId)
        canvas.style.cursor = "grabbing"
      }

      const onPointerMove = (e: PointerEvent) => {
        if (!isDragging) return
        const dx = e.clientX - prevX
        prevX = e.clientX
        velocity = dx * DRAG_SENSITIVITY
        userRotRef.current += velocity
      }

      const onPointerUp = () => {
        isDragging = false
        canvas.style.cursor = "grab"
      }

      canvas.addEventListener("pointerdown", onPointerDown)
      canvas.addEventListener("pointermove", onPointerMove)
      canvas.addEventListener("pointerup", onPointerUp)
      canvas.addEventListener("pointercancel", onPointerUp)
      canvas.style.cursor = "grab"

      const animate = () => {
        if (!running) return
        const rock = rockSceneRef.current
        if (rock) {
          if (!isDragging) {
            userRotRef.current += velocity + AUTO_ROTATE_SPEED
            velocity *= INERTIA_DECAY
          }
          rock.rotation.x = scrollRotRef.current   // scroll-driven X roll
          rock.rotation.y = userRotRef.current     // drag + auto-rotate Y spin
        }
        renderer.render(scene, camera)
        animFrameRef.current = requestAnimationFrame(animate)
      }
      animate()

      return () => {
        running = false
        cancelAnimationFrame(animFrameRef.current)
        canvas.removeEventListener("pointerdown", onPointerDown)
        canvas.removeEventListener("pointermove", onPointerMove)
        canvas.removeEventListener("pointerup", onPointerUp)
        canvas.removeEventListener("pointercancel", onPointerUp)
        draco.dispose()
        renderer.dispose()
      }
    }

    let cleanup: (() => void) | undefined
    initThree().then((fn) => { cleanup = fn })

    return () => {
      running = false
      cancelAnimationFrame(animFrameRef.current)
      if (cleanup) cleanup()
    }
  }, [])

  useGSAP(() => {
    if (!rockGroupRef.current || !headlineRef.current) return

    // Position + opacity: plays only on entry
    gsap.fromTo(
      rockGroupRef.current,
      { y: () => -window.innerHeight * 0.85, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top bottom",
          end: "top 40%",
          scrub: 0.4,
        },
      }
    )

    // Rotation: spans the full section so every scroll tick drives the roll
    gsap.to({}, {
      scrollTrigger: {
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom top",
        scrub: 0.4,
        onUpdate: (self) => {
          scrollRotRef.current = self.progress * Math.PI * 2 * ROLL_ROTATIONS
        },
      },
    })

    const lines = headlineRef.current.querySelectorAll("[data-line]")
    gsap.from(lines, {
      scrollTrigger: {
        trigger: sectionRef.current,
        start: "top 60%",
      },
      y: 40,
      opacity: 0,
      stagger: 0.14,
      duration: 0.9,
      ease: "power3.out",
    })
  })

  return (
    <section
      id="cta"
      ref={sectionRef}
      data-navtheme="dark"
      style={{
        position: "relative",
        background: "#000000",
        width: "100%",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <span
        style={{
          position: "absolute",
          left: "40px",
          top: "50%",
          transform: "translateY(-50%)",
          fontFamily: "var(--font-body)",
          fontSize: "11px",
          fontWeight: 500,
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          color: "rgba(255,255,255,0.5)",
          writingMode: "vertical-rl",
          textOrientation: "mixed",
          rotate: "180deg",
        }}
      >
        NOT THE FINISH LINE.
      </span>

      <span
        style={{
          position: "absolute",
          right: "40px",
          top: "50%",
          transform: "translateY(-50%)",
          fontFamily: "var(--font-body)",
          fontSize: "11px",
          fontWeight: 500,
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          color: "rgba(255,255,255,0.5)",
          writingMode: "vertical-rl",
          textOrientation: "mixed",
        }}
      >
        IT'S STEP ONE.
      </span>

      <div
        ref={rockGroupRef}
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            display: "block",
            // Responsive display size — render stays 500×500 internally so no quality loss.
            // Adjust the min/max to taste.
            width: "clamp(200px, 35vw, 500px)",
            height: "clamp(200px, 35vw, 500px)",
          }}
        />
      </div>

      <div
        ref={headlineRef}
        style={{
          textAlign: "center",
          marginTop: "24px",
        }}
      >
        <div
          data-line
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(32px, 5vw, 72px)",
            fontWeight: 900,
            textTransform: "uppercase",
            color: "#FFFFFF",
            letterSpacing: "-0.02em",
            lineHeight: 0.95,
          }}
        >
          LET'S BUILD YOUR VISION
        </div>
        <a
          data-line
          href="#contact"
          style={{
            display: "block",
            fontFamily: "var(--font-display)",
            fontSize: "clamp(32px, 5vw, 72px)",
            fontWeight: 900,
            textTransform: "uppercase",
            color: "#FFFFFF",
            letterSpacing: "-0.02em",
            lineHeight: 0.95,
            textDecoration: "underline",
            textUnderlineOffset: "10px",
            textDecorationThickness: "3px",
            textDecorationColor: "#FFFFFF",
            transition: "opacity 0.2s ease",
            marginTop: "4px",
          }}
          onMouseEnter={(e) =>
            ((e.currentTarget as HTMLAnchorElement).style.opacity = "0.7")
          }
          onMouseLeave={(e) =>
            ((e.currentTarget as HTMLAnchorElement).style.opacity = "1")
          }
        >
          WORK WITH US
        </a>
      </div>

      <style>{`
        @media (max-width: 767px) {
          #cta [style*="writing-mode"] { display: none; }
        }
      `}</style>
    </section>
  )
}
