// Three.js scene factory — use this instead of setting up scenes manually

import * as THREE from "three"

export const createRenderer = (
  canvas: HTMLCanvasElement,
  options?: Partial<THREE.WebGLRendererParameters>
): THREE.WebGLRenderer => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    ...options
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(canvas.clientWidth, canvas.clientHeight)
  return renderer
}

export const createCamera = (
  fov = 60,
  aspect = 1,
  near = 0.1,
  far = 100
): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(fov, aspect, near, far)
  camera.position.set(0, 0, 5)
  return camera
}

export { THREE }
