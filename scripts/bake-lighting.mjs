// Bakes the 3D scenes' lighting (three.js's "room" environment, blurred) into one small file, so the cup and the
// V60 film don't have to build it on every visit. Building it means compiling several big shaders on the spot,
// which froze phones for about a second; loading the baked file costs one tiny shader instead.
//
//   npm run bake:lighting
//
// Re-run it if the lighting recipe changes (RoomEnvironment, its blur 0.04, or the three.js version).
// Output: public/lighting/room-light.bin, read by loadBakedLighting() in components/three/stay-cup-scene.js.
// It is exactly what PMREMGenerator.fromScene(new RoomEnvironment(), 0.04) makes (the same "cubeUV" layout),
// stored as RGBE (8-bit colour + shared exponent, ~0.4% precision), each byte replaced by its difference from a
// guess made from its left, upper and upper-left neighbours (same channel; like PNG's filters), then deflate-
// compressed (~215 KB). The browser undoes it with DecompressionStream("deflate-raw").
// File (after inflating): "SL01", width and height (uint16, little-endian), then width x height x 4 bytes.

import fs from "node:fs"
import path from "node:path"
import zlib from "node:zlib"
import { importMap, openPage, root } from "./headless-chrome.mjs"

const out = path.join(root, "public/lighting/room-light.bin")

const page = `<!doctype html><meta charset="utf-8">${importMap}
<script type="module">
  import * as THREE from "three"
  import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"
  window.bake = () => {
    const renderer = new THREE.WebGLRenderer()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const rt = pmrem.fromScene(new RoomEnvironment(), 0.04)       // the same call the scenes made at runtime
    const { width, height } = rt
    const half = new Uint16Array(width * height * 4)
    renderer.readRenderTargetPixels(rt, 0, 0, width, height, half)
    // half floats -> RGBE bytes: the brightest channel sets the exponent, the colour keeps 8 bits under it
    const bytes = new Uint8Array(width * height * 4)
    for (let i = 0; i < width * height; i++) {
      const r = THREE.DataUtils.fromHalfFloat(half[i * 4]), g = THREE.DataUtils.fromHalfFloat(half[i * 4 + 1]), b = THREE.DataUtils.fromHalfFloat(half[i * 4 + 2])
      const m = Math.max(r, g, b)
      if (!(m > 1e-30)) continue                                     // black: all four bytes stay 0
      const e = Math.ceil(Math.log2(m) + 1e-9), s = 255 / 2 ** e
      bytes[i * 4] = Math.round(r * s); bytes[i * 4 + 1] = Math.round(g * s); bytes[i * 4 + 2] = Math.round(b * s); bytes[i * 4 + 3] = e + 128
    }
    renderer.dispose(); pmrem.dispose(); rt.dispose()
    let bin = ""; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return { width, height, data: btoa(bin) }
  }
  window.pageReady = true
</script>`

const chrome = await openPage(page)
try {
  const { width, height, data } = await chrome.evaluate("bake()")
  // gradient guess: left + up - upper-left (clamped to 0..255); store the difference (mod 256)
  const px = Buffer.from(data, "base64")
  const res = Buffer.alloc(px.length)
  const row = width * 4
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let c = 0; c < 4; c++) {
    const i = y * row + x * 4 + c
    const a = x ? px[i - 4] : 0, b = y ? px[i - row] : 0, d = x && y ? px[i - row - 4] : 0
    res[i] = (px[i] - Math.max(0, Math.min(255, a + b - d))) & 255
  }
  const head = Buffer.alloc(8)
  head.write("SL01", 0, "ascii")
  head.writeUInt16LE(width, 4)
  head.writeUInt16LE(height, 6)
  const packed = zlib.deflateRawSync(Buffer.concat([head, res]), { level: 9 })
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, packed)
  console.log(`${path.relative(root, out)}  ${width}x${height}  ${(packed.length / 1024).toFixed(0)} KB`)
} finally {
  await chrome.close()
}
