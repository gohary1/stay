// Renders the V60 film's five shots (establish, grind, bloom, pour, wait) as still images, from the real film on
// the running site: devices that don't get the film's 3D (components/three/device-gate.ts) and reduced motion show
// these instead, cross-faded by scroll (components/home/V60Film.tsx).
//
//   npm run render:film-stills                         (the site must be running: npm run dev, or build + start)
//   npm run render:film-stills -- http://localhost:3003
//
// Two looks: "phone" (390 x 844 screen, 2x pixels: the film's phone framing) and "wide" (1600 x 1000, 1x).
// Each shot is taken where the camera has just arrived in that chapter (the intro just after the film pins),
// with the page's texts hidden.
// Re-run it when the film's model, shots (components/home/v60-film.ts) or words change.
// Output: public/images/film/film-<phone|wide>-<0..4>.webp
// Needs Google Chrome (set CHROME_PATH if it isn't in the default Windows place). No extra packages.

import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"
import { launch, root } from "./headless-chrome.mjs"

const site = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "")
const outDir = path.join(root, "public/images/film")
const looks = [
  { name: "phone", width: 390, height: 844, dpr: 2, mobile: true },
  { name: "wide", width: 1600, height: 1000, dpr: 1, mobile: false },
]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

fs.mkdirSync(outDir, { recursive: true })
for (const look of looks) {
  const tab = await launch()
  try {
    const { send, evaluate } = tab
    await send("Page.enable")
    await send("Emulation.setDeviceMetricsOverride", { width: look.width, height: look.height, deviceScaleFactor: look.dpr, mobile: look.mobile })
    if (look.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 })
    await send("Page.navigate", { url: site + "/" })
    await sleep(6000) // preloader, hero
    // hide everything drawn over the film (texts, progress, sticker, nav), the band's rounded corners and the
    // scrollbar, so only the 3D frame is captured
    await evaluate(`(() => { const s = document.createElement("style"); s.textContent = ".film-intro,.film-chapters,.film-prog,.film-hint,.film-skip,.film-sticker,.film-status,header,nav{visibility:hidden!important}.corner-band{border-radius:0!important}html{scrollbar-width:none}"; document.head.appendChild(s) })()`)
    // scrolling goes through real wheel input: the site's smooth scroll (Lenis) owns the scroll position
    const scrollTo = async (y) => {
      for (let k = 0; k < 6; k++) {
        const cur = await evaluate("scrollY")
        if (Math.abs(cur - y) < 2) return
        await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: look.width / 2, y: look.height / 2, deltaX: 0, deltaY: y - cur })
        await sleep(1500)
      }
    }
    const filmTop = () => evaluate(`document.querySelector(".film").getBoundingClientRect().top + scrollY`)
    // go to the film and wait until its 3D is ready
    await scrollTo(await filmTop())
    for (let i = 0; i < 120 && !(await evaluate(`!!document.querySelector(".film-status[data-hidden]")`)); i++) await sleep(250)
    // where the camera has just arrived: intro = 0; chapter c = c + its camera-move share
    const shots = await evaluate(`(() => {
      const ms = Math.max(${look.mobile ? 0.9 : 0.5}, 0.37) // moveShare (phone / desktop) in components/home/v60-film.ts
      return [0.02, ms + 0.02, 1 + ms + 0.02, 2 + ms + 0.02, 3 + ms + 0.02]
    })()`)
    for (let i = 0; i < shots.length; i++) {
      const len = await evaluate(`document.querySelector(".film").offsetHeight - document.querySelector(".film-stage").offsetHeight`)
      await scrollTo(Math.round((await filmTop()) + (shots[i] / 4) * len))
      await sleep(3500) // the camera glides to the scroll position (speed-limited), then settles
      // pinned: the film's drawing area fills the screen exactly, so the screenshot is the frame
      const shot = await send("Page.captureScreenshot", { format: "png" })
      const file = path.join(outDir, `film-${look.name}-${i}.webp`)
      await sharp(Buffer.from(shot.result.data, "base64")).webp({ quality: 82, effort: 6 }).toFile(file)
      console.log(`${path.relative(root, file)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`)
    }
  } finally {
    await tab.close()
  }
}
