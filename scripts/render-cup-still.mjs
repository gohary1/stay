// Renders the hero cup's still images from the real 3D scene (stay-cup-scene.js + the GLB + the baked lighting),
// so they match the live cup's first frame: same camera, lights, tone mapping and look, upright, no mouse lean /
// tilt, animations at time 0, transparent background.
//
//   npm run render:cup-still
//
// Each size is drawn exactly the way the live cup draws a drawing area of that many pixels (same renderer and
// anti-aliasing), so the still is as sharp as the live cup on that screen and the fade between them doesn't show.
// The sizes, and which screen gets which, come from components/home/cup-stills.ts (HeroCup.tsx and the preload
// in Hero.tsx use the same list). Saved as near-lossless WebP (full colour detail, ~0.6/255 average difference).
// Re-run it whenever the cup GLB, stay-cup-scene.js, the lighting or the cup look in hero-tuning.ts change.
// Output: public/images/hero/cup-still-<look>-<width>.webp (old cup-still-* files are removed first).
// Needs Google Chrome (set CHROME_PATH if it isn't in the default Windows place). No extra packages.

import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"
import { cupStillSets, cupStillUrl } from "../components/home/cup-stills.ts"
import { heroTuningDefaults as T } from "../components/home/hero-tuning.ts"
import { importMap, openPage, root } from "./headless-chrome.mjs"

const outDir = path.join(root, "public/images/hero")
const lookOf = { phone: T.phone, laptop: T.laptop, big: T.bigScreen }

const page = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}</style>${importMap}
<div id="box"></div>
<script type="module">
  import { createStayCup } from "/components/three/stay-cup-scene.js"
  let app = null
  const frames = (n) => new Promise((r) => { const f = () => (--n ? requestAnimationFrame(f) : r()); requestAnimationFrame(f) })
  // one cup per look; drawn at 1 pixel per CSS pixel, so the box size = the image size in pixels
  window.loadCup = (look) => new Promise((resolve, reject) => {
    if (app) app.dispose()
    const box = document.getElementById("box")
    box.style.cssText = "width:400px;height:400px"
    app = createStayCup(box, "/public/models/stay_cup_animated.glb", {
      background: null, coffeeBrightness: look.coffeeBrightness, exposure: look.exposure, iceReaction: look.iceReaction,
      tilt: false, mouseLean: false, pauseOffscreen: false, autoReturn: look.autoReturn,
      maxPixelRatio: 1, adaptiveResolution: false, lighting: "/public/lighting/room-light.bin",
      onReady: () => { app.renderer.setAnimationLoop(null); resolve() },
    })
    setTimeout(() => reject(new Error("the cup did not load within 60 s")), 60000)
  })
  window.renderStill = async (size) => {
    document.getElementById("box").style.cssText = "width:" + size + "px;height:" + size + "px"
    await frames(2)                       // the scene resizes itself to the box
    app.state.time = 0
    app.step(0)                           // the first frame's pose: time 0, upright
    app.render()
    const c = app.renderer.domElement
    if (c.width !== size || c.height !== size) throw new Error("drew " + c.width + "x" + c.height + ", wanted " + size)
    return c.toDataURL("image/png")       // same task as render(): the picture is still there
  }
  window.pageReady = true
</script>`

const chrome = await openPage(page, { width: 1700, height: 1700 })
try {
  fs.mkdirSync(outDir, { recursive: true })
  for (const f of fs.readdirSync(outDir)) if (/^cup-still-.*\.webp$/.test(f)) fs.rmSync(path.join(outDir, f))
  let total = 0
  for (const set of cupStillSets(T)) {
    await chrome.evaluate(`loadCup(${JSON.stringify(lookOf[set.look])})`)
    const sizes = []
    for (const w of set.widths) {
      const png = Buffer.from((await chrome.evaluate(`renderStill(${w})`)).split(",")[1], "base64")
      const file = path.join(root, "public", cupStillUrl(set.look, w))
      await sharp(png).webp({ nearLossless: true, quality: 60, alphaQuality: 100, effort: 6 }).toFile(file)
      const kb = fs.statSync(file).size / 1024
      total += kb
      sizes.push(`${w}:${kb.toFixed(0)}`)
    }
    console.log(`${set.look}: ${sizes.join("  ")}  (width:KB)`)
  }
  console.log(`total ${(total / 1024).toFixed(1)} MB in public/images/hero`)
} finally {
  await chrome.close()
}
