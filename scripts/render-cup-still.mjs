// Renders the hero cup's still images from the real 3D scene (stay-cup-scene.js + the GLB),
// so they match the live cup's first frame exactly: same camera, lights, tone mapping and look,
// upright, no mouse lean / tilt, animations at time 0, transparent background.
//
//   npm run render:cup-still
//
// Re-run it whenever the cup GLB, stay-cup-scene.js or the cup look in hero-tuning.ts change.
// Output: public/images/hero/cup-still-<look>-<size>.webp (used by components/home/HeroCup.tsx).
// Needs Google Chrome installed (set CHROME_PATH if it isn't in the default Windows place).
// No extra packages: plain Node + headless Chrome (DevTools protocol) + sharp (already a dependency).

import { spawn } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { heroTuningDefaults as T } from "../components/home/hero-tuning.ts"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outDir = path.join(root, "public/images/hero")
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"

// the three looks the hero uses (components/home/hero-tuning.ts): phone + tablet share one,
// laptop (1024–1999 px), big screen (2000 px+). Sizes = the cup's square drawing area at 1x / 2x.
const looks = [
  { name: "phone", look: T.phone, sizes: [480, 960] },
  { name: "laptop", look: T.laptop, sizes: [480, 960] },
  { name: "big", look: T.bigScreen, sizes: [768, 1536] },
]

// ---- tiny static server: the page, three.js, the scene file and the model
const types = { ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary", ".html": "text/html" }
const page = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:transparent}</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<div id="box"></div>
<script type="module">
  import { createStayCup } from "/components/three/stay-cup-scene.js"
  window.renderStill = (size, look) => new Promise((resolve, reject) => {
    const box = document.getElementById("box")
    box.replaceChildren()
    box.style.cssText = "width:" + size + "px;height:" + size + "px"
    const app = createStayCup(box, "/public/models/stay_cup_animated.glb", {
      background: null, coffeeBrightness: look.coffeeBrightness, exposure: look.exposure, iceReaction: look.iceReaction,
      tilt: false, mouseLean: false, pauseOffscreen: false, autoReturn: look.autoReturn,
      onReady: () => requestAnimationFrame(() => {
        app.renderer.setAnimationLoop(null)
        app.state.time = 0
        app.step(0)          // the first frame's pose: time 0, upright
        app.render()
        const url = app.renderer.domElement.toDataURL("image/png")   // same task as render(): the picture is still there
        app.dispose()
        resolve(url)
      }),
    })
    setTimeout(() => reject(new Error("the cup did not load within 60 s")), 60000)
  })
  window.pageReady = true
</script>`
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, "http://x").pathname)
  if (url === "/") return res.writeHead(200, { "content-type": "text/html" }).end(page)
  const file = path.join(root, url)
  if (!file.startsWith(root) || !fs.existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" })
  fs.createReadStream(file).pipe(res)
})
await new Promise((r) => server.listen(0, "127.0.0.1", r))
const base = `http://127.0.0.1:${server.address().port}/`

// ---- headless Chrome via the DevTools protocol
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "cup-still-"))
const port = 9400 + Math.floor(Math.random() * 400)
const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run",
  "--ignore-gpu-blocklist", "--enable-gpu", "about:blank"], { stdio: "ignore" })
let target
for (let i = 0; i < 75 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page") } catch {}
  await sleep(200)
}
if (!target) throw new Error("Chrome did not start (set CHROME_PATH?)")
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener("open", r))
let id = 0
const pending = new Map()
ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id) } })
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async (expression) => {
  const m = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })
  if (m.result?.exceptionDetails) throw new Error(m.result.exceptionDetails.exception?.description || "page error")
  return m.result.result.value
}

try {
  await send("Page.enable")
  await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1600, deviceScaleFactor: 1, mobile: false })
  await send("Page.navigate", { url: base })
  for (let i = 0; i < 100 && !(await evaluate("!!window.pageReady")); i++) await sleep(100)
  fs.mkdirSync(outDir, { recursive: true })
  for (const { name, look, sizes } of looks) {
    for (const size of sizes) {
      const png = Buffer.from((await evaluate(`renderStill(${size}, ${JSON.stringify(look)})`)).split(",")[1], "base64")
      const file = path.join(outDir, `cup-still-${name}-${size}.webp`)
      await sharp(png).webp({ quality: 90, alphaQuality: 100, smartSubsample: true, effort: 6 }).toFile(file)
      console.log(`${path.relative(root, file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`)
    }
  }
} finally {
  ws.close()
  proc.kill()
  server.close()
  await sleep(300)
  try { fs.rmSync(profile, { recursive: true, force: true }) } catch {}
}
