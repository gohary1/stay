// Shared by the render scripts (render-cup-still.mjs, bake-lighting.mjs): a tiny static server for the repo
// (so a page can import three.js, the cup scene and the model straight from the files) and a headless Chrome
// driven over the DevTools protocol. No extra packages: plain Node + Chrome.
// Needs Google Chrome installed (set CHROME_PATH if it isn't in the default Windows place; CHROME_FLAGS adds flags).

import { spawn } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const chrome = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe"
const types = { ".js": "text/javascript", ".mjs": "text/javascript", ".glb": "model/gltf-binary", ".html": "text/html", ".bin": "application/octet-stream" }
export const importMap = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** headless Chrome with one tab: { send, evaluate, close } */
export async function launch() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "stay-render-"))
  const port = 9400 + Math.floor(Math.random() * 400)
  const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run",
    "--ignore-gpu-blocklist", "--enable-gpu", ...(process.env.CHROME_FLAGS ? process.env.CHROME_FLAGS.split(" ") : []), "about:blank"], { stdio: "ignore" })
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
  const close = async () => {
    ws.close()
    proc.kill()
    await sleep(300)
    try { fs.rmSync(profile, { recursive: true, force: true }) } catch {}
  }
  return { send, evaluate, close }
}

/** serves `page` at "/" and any repo file by its path; opens it in headless Chrome. Returns { evaluate, send, close } */
export async function openPage(page, { width = 1600, height = 1600 } = {}) {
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

  const chromeTab = await launch()
  const { send, evaluate } = chromeTab
  const close = async () => {
    await chromeTab.close()
    server.close()
  }
  try {
    await send("Page.enable")
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false })
    await send("Page.navigate", { url: base })
    for (let i = 0; i < 100 && !(await evaluate("!!window.pageReady")); i++) await sleep(100)
  } catch (e) {
    await close()
    throw e
  }
  return { evaluate, send, close }
}
