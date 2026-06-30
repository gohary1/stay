// Three.js scene factory utilities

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
    ...options,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(canvas.clientWidth, canvas.clientHeight)
  renderer.setClearColor(0x000000, 0)
  return renderer
}

export const createCamera = (
  fov = 45,
  aspect = 1,
  near = 0.1,
  far = 100
): THREE.PerspectiveCamera => {
  const camera = new THREE.PerspectiveCamera(fov, aspect, near, far)
  camera.position.set(0, 0, 5.5)
  return camera
}

/**
 * Creates a procedural rock mesh using displaced IcosahedronGeometry.
 * No external assets required — purely GPU-side geometry.
 */
export const createRockMesh = (): THREE.Mesh => {
  const geo = new THREE.IcosahedronGeometry(1.8, 4)
  const positions = geo.attributes.position as THREE.BufferAttribute
  const v3 = new THREE.Vector3()

  // Displace each vertex along its normalised direction
  for (let i = 0; i < positions.count; i++) {
    v3.fromBufferAttribute(positions, i)
    v3.normalize()

    const d =
      Math.sin(v3.x * 5.1 + v3.y * 3.7) * 0.18 +
      Math.cos(v3.y * 4.2 + v3.z * 2.9) * 0.14 +
      Math.sin(v3.z * 6.3 + v3.x * 1.8) * 0.11 +
      Math.cos(v3.x * 2.5 + v3.z * 4.1) * 0.09

    const r = 1.8 + d
    positions.setXYZ(i, v3.x * r, v3.y * r, v3.z * r)
  }

  geo.computeVertexNormals()

  // Warm stone vertex colours
  const colors = new Float32Array(positions.count * 3)
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i)
    const t = Math.max(0, Math.min(1, (y + 2.5) / 5))
    colors[i * 3]     = 0.48 + t * 0.16
    colors[i * 3 + 1] = 0.42 + t * 0.10
    colors[i * 3 + 2] = 0.33 + t * 0.06
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3))

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true,
  })

  return new THREE.Mesh(geo, mat)
}

export { THREE }
