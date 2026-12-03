// Stay iced cup – interactive scene (plain three.js, framework-free).
// - Drag the cup to turn it in any direction (it eases back upright after you let go: returnDelay, returnSpeed, setReturn()). Only the cup itself grabs
//   (its real shape + grabMargin px), not the empty drawing area around it. Phones: a finger has to move sideways
//   first (touchSlop px) to turn the cup; up/down first is left to the page, so scrolling past never counts as a drag.
// - The coffee stays level with the ground, sloshes when you move it, and keeps its volume (upside down too).
// - Bubbles keep playing (CoffeeIdle); floating ice rides on the coffee surface; wall ice stays pressed to the wall.
// - Hovering the cup spins the paper topper in place.
// - Flick and let go: the cup keeps turning, slows down, then eases back upright (fling).
// - Desktop: the cup leans and turns a little towards the mouse, wherever it is on the page (mouseLean).
// - Quick start: the coffee level table is pre-computed, and every shader is prepared in the background before the cup shows.
// - Light when idle: once everything has settled it draws 30 frames a second (full rate again on any input), skips the
//   floating-ice check while upright, checks only ~135 outer points per ice cube, and doesn't re-check the
//   see-through materials' settings every frame.
// - Baked lighting: the blurred "room" lighting is loaded from a small file made ahead of time (npm run bake:lighting,
//   option `lighting`) instead of being built on every visit, which compiled several big shaders at once and froze
//   phones for about a second. If the file can't be loaded it is built the old way.
// - Sharp, and adapts: it draws at the screen's full pixel ratio (up to maxPixelRatio, 3 = every pixel of a phone
//   screen). If the frame rate stays under minFps for 2 s while the cup is moving, it steps the pixel ratio down
//   (3 → 2.5 → 2 → 1.75 → 1.5 → 1.25 → 1) and steps back up once it runs smoothly again (adaptiveResolution).
// This copy (stay. repo) is the master: after changing it, copy it to F:\blender\stay_cup\web\.
//
// usage:  const app = createStayCup(containerElement, '/models/stay_cup_animated.glb', { background: '#FCFCE4', lighting: '/lighting/room-light.bin' });
//         ...  app.dispose();

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; // opens meshopt-compressed GLBs
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ---- cup geometry (metres, glTF space, y up) – matches the model ----
const LEVEL = 0.1365;                 // coffee height when upright
const LID_IN = 0.1455;                // inside of the lid
const HC = 0.139, R_TOP = 0.0478, E_CX = 0.016, E_CZ = 0.022, E_A = 0.0215, E_B = 0.022, R_BOT = E_CX + E_A;
function wallR(y) {
  if (y >= HC) return R_TOP;
  if (y >= E_CZ) return R_BOT + (R_TOP - R_BOT) * (y - E_CZ) / (HC - E_CZ);
  const t = (E_CZ - y) / E_B; return E_CX + E_A * Math.sqrt(Math.max(0, 1 - t * t));
}
const innerR = (y) => wallR(y) - 0.0006;

// For every tilt angle (0..180 degrees), where the flat coffee surface must sit so the coffee keeps the same volume.
// Worked out once ahead of time (40,000 points sampled inside the cup, then the right percentile along the tilted
// "up" direction) and stored here, because computing it in the browser froze the page for seconds.
// If the cup shape, LEVEL or LID_IN ever change, these numbers must be regenerated.
const LEVEL_TABLE = new Float64Array([
  0.13650109, 0.13648691, 0.13646118, 0.13637797, 0.13627746, 0.13612975, 0.13590076, 0.13563322, 0.1353189, 0.13497682,
  0.1345753, 0.13412094, 0.13367034, 0.13321076, 0.13269411, 0.13219516, 0.13161202, 0.131008, 0.13035212, 0.12973744,
  0.12911243, 0.12841333, 0.12773757, 0.12700269, 0.12621274, 0.1253629, 0.12457476, 0.1237394, 0.12286439, 0.1219556,
  0.12099573, 0.11996394, 0.11895644, 0.11793873, 0.11689176, 0.11582358, 0.1146938, 0.11357925, 0.11244804, 0.11128569,
  0.11005587, 0.10883271, 0.10758593, 0.10633071, 0.10504066, 0.10363969, 0.10233209, 0.10100156, 0.099628589, 0.098205789,
  0.096800049, 0.095353368, 0.093825125, 0.092302089, 0.090792246, 0.08922283, 0.087648629, 0.086045445, 0.084440053, 0.082801536,
  0.081134418, 0.079492326, 0.077881138, 0.076199192, 0.074485497, 0.072822134, 0.071074647, 0.069357794, 0.067653609, 0.065985127,
  0.064182182, 0.062447278, 0.060728327, 0.058939923, 0.057123364, 0.055354283, 0.053539518, 0.05173936, 0.04999767, 0.048328771,
  0.046630215, 0.044824328, 0.043161994, 0.041509148, 0.039804039, 0.038172352, 0.036532788, 0.034990864, 0.033459199, 0.031963854,
  0.03048239, 0.029014467, 0.027461957, 0.026105814, 0.02466602, 0.023315044, 0.021955193, 0.020621355, 0.019273045, 0.017932529,
  0.016627415, 0.015258825, 0.01403855, 0.0127607, 0.01151075, 0.010371554, 0.0093140734, 0.0082673892, 0.0072883169, 0.0062747928,
  0.0053841898, 0.0045142194, 0.0036580366, 0.0028220893, 0.0020196319, 0.0012111148, 0.0004636272, -0.00031084691, -0.0010659453, -0.0017619765,
  -0.0024065493, -0.0030863057, -0.0037547225, -0.0043606548, -0.0049146302, -0.0055176857, -0.0061179361, -0.0067058382, -0.0072837154, -0.0078069262,
  -0.0082697587, -0.0087522252, -0.0092583798, -0.0097712825, -0.01025314, -0.010697414, -0.01116485, -0.011563997, -0.011954093, -0.012404939,
  -0.012752275, -0.013049451, -0.013465342, -0.01385528, -0.014195908, -0.014480467, -0.014811943, -0.015080952, -0.015429743, -0.015682849,
  -0.015978651, -0.016218602, -0.016476662, -0.016688937, -0.016944476, -0.017153762, -0.017320012, -0.017573167, -0.017736479, -0.017888337,
  -0.018027021, -0.018248074, -0.018376701, -0.018474151, -0.018627505, -0.018794656, -0.018908068, -0.019044448, -0.01913032, -0.019155914,
  -0.019181294, -0.019247903, -0.019267363, -0.01932884, -0.01943542, -0.019471187, -0.019516735, -0.019569821, -0.019568724, -0.019609979,
  -0.019614293,
]);
function buildLevelTable() { return LEVEL_TABLE; }
function levelFor(table, theta) {           // theta: angle between liquid "up" and cup axis
  const f = Math.min(180, Math.max(0, (theta * 180) / Math.PI)), i = Math.floor(f), t = f - i;
  return table[i] * (1 - t) + table[Math.min(180, i + 1)] * t;
}

// The outer points of an ice cube, picked once when the model loads: for 1024 evenly spread directions, the vertex
// that sticks out furthest that way (points on its convex hull). "Keep the ice inside the cup" only needs the
// outermost points, so it checks these (~135 per cube) instead of all 726 vertices every frame.
// Measured against all vertices over 1,500 random turns: never more than 0.08 mm off (a 17.7 mm cube).
function hullPoints(geometry, dirs = 1024) {
  const pos = geometry.attributes.position, n = pos.count, P = new Float32Array(n * 3), picked = new Set();
  for (let i = 0; i < n; i++) { P[i * 3] = pos.getX(i); P[i * 3 + 1] = pos.getY(i); P[i * 3 + 2] = pos.getZ(i); }   // plain numbers: fast loop below
  for (let k = 0; k < dirs; k++) {
    const y = 1 - (2 * (k + 0.5)) / dirs, r = Math.sqrt(1 - y * y), a = k * Math.PI * (3 - Math.sqrt(5));   // Fibonacci sphere
    const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    let best = 0, bestDot = -Infinity;
    for (let i = 0, j = 0; i < n; i++, j += 3) { const dot = P[j] * dx + P[j + 1] * y + P[j + 2] * dz; if (dot > bestDot) { bestDot = dot; best = i; } }
    picked.add(best);
  }
  const out = new Float32Array(picked.size * 3); let j = 0;
  for (const i of picked) { out[j++] = P[i * 3]; out[j++] = P[i * 3 + 1]; out[j++] = P[i * 3 + 2]; }
  return out;
}

// three.js draws a double-sided see-through material (the cup, lid, straw) by flipping it to back-side and back
// every frame, and each flip marks it "changed", so it re-checks all of that material's settings twice a frame.
// The flip only changes which faces are culled (read fresh each draw); the shader is the same, because a
// double-sided shader already turns its normals round on back faces. So those two flips don't count as changes.
function ignoreSideFlips(m) {
  let side = m.side;
  Object.defineProperty(m, 'needsUpdate', {
    configurable: true,
    set(v) {
      if (v !== true) return;
      const flip = (side === THREE.DoubleSide && m.side === THREE.BackSide) || (side === THREE.BackSide && m.side === THREE.DoubleSide);
      side = m.side;
      if (!flip) m.version++;
    },
  });
}

// Unpacking the meshopt-compressed models happens in two background workers instead of on the page's main thread
// (once per page). Needs worker-src blob: in a Content Security Policy.
let meshoptWorkers = false;
export function startMeshoptWorkers() {
  if (meshoptWorkers || typeof Worker === 'undefined' || !MeshoptDecoder.useWorkers) return;
  meshoptWorkers = true;
  const startWorkers = MeshoptDecoder.useWorkers;   // (three.js's name, not a React hook)
  try { startWorkers.call(MeshoptDecoder, 2); } catch (_) { /* falls back to the main thread */ }
}

// The baked lighting (scripts/bake-lighting.mjs): exactly what new PMREMGenerator(renderer).fromScene(new
// RoomEnvironment(), 0.04) makes, stored compactly. Unpacking it on the graphics card takes one tiny shader.
// Resolves with a render target whose .texture goes in scene.environment (dispose the target when done).
export async function loadBakedLighting(renderer, url) {
  if (typeof DecompressionStream === 'undefined') throw new Error('no DecompressionStream');
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error('lighting file: ' + res.status);
  const buf = new Uint8Array(await new Response(res.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  if (String.fromCharCode(buf[0], buf[1], buf[2], buf[3]) !== 'SL01') throw new Error('lighting file: unknown format');
  const w = buf[4] | (buf[5] << 8), h = buf[6] | (buf[7] << 8), row = w * 4, px = buf.subarray(8);
  if (px.length !== w * h * 4) throw new Error('lighting file: wrong size');
  // undo the gradient guess (left + up - upper-left), in place, row by row (128 rows at a time, so it never
  // holds the page up for long on a slow phone)
  for (let y = 0; y < h; y++) {
    if (y && y % 128 === 0) await new Promise((r) => setTimeout(r, 0));
    for (let i = y * row, end = i + row; i < end; i++) {
      const x = i - y * row, a = x >= 4 ? px[i - 4] : 0, b = y ? px[i - row] : 0, d = x >= 4 && y ? px[i - row - 4] : 0;
      const g = a + b - d;
      px[i] = (px[i] + (g < 0 ? 0 : g > 255 ? 255 : g)) & 255;
    }
  }
  // RGBE bytes -> the half-float lighting image, drawn 1:1 into a target set up like PMREMGenerator's own
  const src = new THREE.DataTexture(px, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  src.magFilter = src.minFilter = THREE.NearestFilter; src.generateMipmaps = false; src.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(w, h, {
    magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, type: THREE.HalfFloatType,
    format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false,
  });
  rt.texture.mapping = THREE.CubeUVReflectionMapping; rt.texture.name = 'PMREM.cubeUv';
  // (texelFetch reads each stored pixel exactly; GLSL 3 = WebGL 2, which three.js always uses now)
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: { t: { value: src } }, depthTest: false, depthWrite: false,
    vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; uniform sampler2D t; out vec4 o; void main(){'
      + ' vec4 c = texelFetch(t, ivec2(gl_FragCoord.xy), 0);'
      + ' o = vec4(c.a > 0.0 ? c.rgb * exp2(c.a * 255.0 - 128.0) : vec3(0.0), 1.0); }',
  });
  const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), mat);
  quad.frustumCulled = false;
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(quad, new THREE.Camera()); renderer.setRenderTarget(prev);
  src.dispose(); mat.dispose(); quad.geometry.dispose();
  return rt;
}

// Adaptive resolution (shared with the V60 film): draw at the screen's own pixel ratio, up to `max`. Call frame()
// after each drawn frame. Only frames drawn at full rate count (pass full=false for deliberately slowed frames),
// and not during a grace period (e.g. the first second after the scene appears). Under minFps over 2 s: one step
// down (3, 2.5, 2, 1.75, 1.5, 1.25, 1). 4 s at minFps or better: one step back up, unless that step failed
// recently (it waits 10 s, then 20 s, 40 s… after each failure, so it doesn't flip back and forth).
// A step down has to help: if the next 2 s aren't at least 10% faster, the slowness isn't the pixels (it's the
// processor), so it goes back up and doesn't try stepping down again for 30 s (sharpness kept for nothing lost).
export function adaptivePixelRatio(renderer, { max = 3, minFps = 50, enabled = true } = {}) {
  const top = Math.max(0.5, Math.min(window.devicePixelRatio || 1, max));
  const steps = [top, ...[2.5, 2, 1.75, 1.5, 1.25, 1].filter((r) => r < top - 0.01)];
  let at = 0, last = 0;
  const f = { frames: 0, since: 0, okSince: 0, wait: new Map(), blockedUntil: new Map(), graceUntil: 0, count: 0, countSince: 0, now: 0,
    rateBefore: 0, judging: false, noDownUntil: 0 };
  renderer.setPixelRatio(top);
  const restart = (now) => { f.frames = 0; f.since = now; f.okSince = now; };
  const setStep = (i, now) => { at = i; renderer.setPixelRatio(steps[i]); restart(now); };
  function adapt(now, full, gap) {
    if (!enabled || steps.length < 2) return;
    // (a gap over 5 s = the tab was hidden; the scene's own pauses call pause() — anything else is a slow frame)
    if (!full || gap > 5000 || now < f.graceUntil) return restart(now);
    f.frames++;
    const span = now - f.since;
    if (span < 2000) return;
    const rate = (f.frames * 1000) / span;
    if (f.judging) {                                          // the first 2 s after a step down: did it help?
      f.judging = false;
      if (rate < f.rateBefore * 1.1) { setStep(at - 1, now); f.noDownUntil = now + 30000; return; }
    }
    if (rate < minFps) {
      if (now < f.noDownUntil) return restart(now);           // stepping down didn't help recently
      if (at < steps.length - 1) {
        const w = f.wait.get(at) || 10000;                    // this step failed: wait longer before trying it again
        f.blockedUntil.set(at, now + w); f.wait.set(at, w * 2);
        setStep(at + 1, now);
        f.rateBefore = rate; f.judging = true;
      } else restart(now);
    } else {
      f.frames = 0; f.since = now;                            // next 2 s window
      if (now - f.okSince >= 4000 && at > 0 && now >= (f.blockedUntil.get(at - 1) || 0)) setStep(at - 1, now);
    }
  }
  return {
    top,
    /** the scene stops drawing for a while (e.g. scrolled off screen): the gap until the next frame doesn't count */
    pause() { last = 0; },
    /** ignore frames for the next ms (the first frames after a scene appears are slow for other reasons) */
    grace(ms) { f.graceUntil = performance.now() + ms; },
    /** after each drawn frame; full = drawn at full rate (not a deliberately slowed one) */
    frame(full = true) {
      const now = performance.now(), gap = last ? now - last : 1e9; last = now;
      adapt(now, full, gap);
      f.count++; if (now - f.countSince >= 1000) { f.now = (f.count * 1000) / (now - f.countSince); f.count = 0; f.countSince = now; }
    },
    /** right now: pixel ratio (after any step), frames per second over the last second, and the top ratio */
    stats: () => ({ pixelRatio: renderer.getPixelRatio(), fps: f.now, maxPixelRatio: top }),
  };
}

export function createStayCup(container, url, opts = {}) {
  const o = {
    background: '#FCFCE4', autoReturn: true, returnDelay: 1.2, dragSpeed: 0.008,
    returnSpeed: 2.2,                       // how fast it eases back upright once returnDelay has passed (higher = quicker; setReturn() changes both live)
    sloshFreq: 1.4, sloshDamping: 0.20, sloshGain: 0.45,       // thick frappuccino: slow, heavy slosh
    topperSpin: 2.5,
    exposure: 1.1, envIntensity: 0.75,      // overall brightness of the scene
    coffeeBrightness: 1.2,                  // >1 = lighter coffee colour (1 = as baked in the model)
    iceReaction: 1.4,                       // how strongly the ice reacts when the cup is moved (0 = off, 2 = wild)
    tilt: true,                             // phones: the cup leans when the phone is tilted (coffee and ice react too)
    tiltStrength: 0.7,                      // 1 = the cup leans exactly as much as the phone does
    tiltMax: 35,                            // most the cup leans from tilting, in degrees
    tiltRecenter: 3,                        // seconds until a new way of holding the phone counts as "straight" again
    touchAction: 'pan-y',                   // phones: swipe up/down scrolls the page, swipe sideways tips the cup ('none' = every swipe tips the cup)
    grabMargin: 8,                          // px around the cup's own shape where a press still grabs it (the drawing area is much wider than the cup)
    touchSlop: 10,                          // phones: px a finger moves before we decide "sideways = turn the cup" or "up/down = the page scrolls"
    pauseOffscreen: true,                   // stop drawing while the cup is scrolled out of view (saves battery)
    fling: true,                            // keep turning after a flick, then ease back upright
    flingFriction: 3,                       // how fast the flick slows down (higher = stops sooner)
    mouseLean: true,                        // desktop: lean + turn towards the mouse anywhere on the page
    mouseLeanDeg: 14,                       // most the cup leans towards the mouse, in degrees
    mouseTurnDeg: 28,                       // most the cup turns (label follows the mouse), in degrees
    maxPixelRatio: 3,                       // sharpest it draws: 3 = every pixel of a 3x phone screen (the screen's own ratio if lower)
    adaptiveResolution: true,               // step the pixel ratio down when frames get slow, back up when smooth again
    minFps: 50,                             // under this for 2 s (while moving) = step down
    lighting: null,                         // baked lighting file (npm run bake:lighting); null = build it here (slower start)
    // onReady(): the cup is on screen.  onDrag(): the visitor really dragged it (once per drag, not on a tap)
    ...opts,
  };
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: o.background == null });
  // pixel ratio: start at the screen's own (up to maxPixelRatio); the adaptive steps below can lower it
  const ratio = adaptivePixelRatio(renderer, { max: o.maxPixelRatio, minFps: o.minFps, enabled: o.adaptiveResolution });
  // the see-through plastic first draws what's behind it into an off-screen image; that image is sized from the
  // drawing size x pixel ratio, so the refraction is always as sharp as the rest of the cup (1 = full size)
  renderer.transmissionResolutionScale = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = o.exposure;
  renderer.localClippingEnabled = true;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:' + o.touchAction;   // grab hand: only over the cup (see onCup)
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  if (o.background != null) scene.background = new THREE.Color(o.background);
  // lighting: the baked file if given (fast), else built here (compiles several big shaders: ~1 s freeze on phones)
  let pmrem = null, bakedLight = null;
  const buildLight = () => { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; };
  const lightReady = !o.lighting ? Promise.resolve(buildLight())
    : loadBakedLighting(renderer, o.lighting).then(
      (rt) => { if (disposed) rt.dispose(); else { bakedLight = rt; scene.environment = rt.texture; } },
      () => { if (!disposed) buildLight(); });
  scene.environmentIntensity = o.envIntensity;
  const key = new THREE.DirectionalLight(0xfff4e6, 0.9); key.position.set(-0.6, 0.9, 1.0); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 0.5); rim.position.set(0.5, 0.4, -1.0); scene.add(rim);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 10);
  camera.position.set(0, 0.16, 0.62); camera.lookAt(0, 0.085, 0);

  const pivot = new THREE.Group(); pivot.position.set(0, 0.075, 0); scene.add(pivot);   // turn around the middle of the cup
  const table = buildLevelTable();

  // liquid surface as a clipping plane (world space). three keeps the side where normal·x + constant >= 0
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), LEVEL);
  const state = {
    ready: false, mixer: null, coffee: null, cap: null, topper: null, topperY0: 0, topIce: [],
    q: new THREE.Quaternion(), qShown: new THREE.Quaternion(), qTilt: new THREE.Quaternion(), qMouse: new THREE.Quaternion(), qNudge: new THREE.Quaternion(), tiltOn: false,
    flingV: new THREE.Vector2(), mouse: new THREE.Vector2(), mouseCur: new THREE.Vector2(), qVel: new THREE.Vector3(), lastQ: new THREE.Quaternion(), omega: new THREE.Vector3(),
    slosh: new THREE.Vector2(), sloshV: new THREE.Vector2(), lastInput: -1e9, hovering: false, spin: 0, time: 0, wallIce: [], omegaL: new THREE.Vector3(), prevOmegaL: new THREE.Vector3(),
    calm: 0, idle: false,                   // idle = nothing has moved for a moment (see the end of step)
  };

  // cap: draws the coffee surface where the cut opens the coffee (inside faces), placed exactly on the plane
  const capMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, clipping: true,
    uniforms: {
      uN: { value: new THREE.Vector3(0, 1, 0) }, uC: { value: LEVEL }, uMap: { value: null },
      uInv: { value: new THREE.Matrix4() }, uVP: { value: new THREE.Matrix4() }, uLight: { value: new THREE.Vector3(-0.4, 0.8, 0.5).normalize() }, uBright: { value: o.coffeeBrightness },
    },
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      uniform vec3 uN; uniform float uC; uniform sampler2D uMap; uniform mat4 uInv; uniform mat4 uVP; uniform vec3 uLight; uniform float uBright;
      varying vec3 vW;
      float wallR(float y){
        if (y >= 0.139) return 0.0478;
        if (y >= 0.022) return 0.0375 + (0.0478 - 0.0375) * (y - 0.022) / (0.139 - 0.022);
        float t = (0.022 - y) / 0.022; return 0.016 + 0.0215 * sqrt(max(0.0, 1.0 - t*t));
      }
      float innerR(float y){ return wallR(y) - 0.0006; }
      void main(){
        #include <clipping_planes_fragment>
        vec3 dir = normalize(vW - cameraPosition);
        float t = (uC - dot(uN, cameraPosition)) / dot(uN, dir);
        if (t < 0.0 || t > length(vW - cameraPosition) + 1e-5) discard;   // surface must lie in front of this inside face
        vec3 hit = cameraPosition + dir * t;
        vec3 lp = (uInv * vec4(hit,1.0)).xyz;
        if (lp.y < 0.001 || lp.y > 0.1455 || length(lp.xz) > innerR(lp.y)) discard;          // only inside the cup
        vec3 col = texture2D(uMap, vec2(0.33 + lp.x/0.16, 0.40 + lp.z/0.16)).rgb;
        float dif = 0.55 + 0.45 * max(dot(uN, uLight), 0.0);
        vec3 h = normalize(uLight - dir); float spec = pow(max(dot(uN,h),0.0), 60.0) * 0.25;
        gl_FragColor = vec4(col * uBright * dif + spec, 1.0);
        vec4 cp = uVP * vec4(hit,1.0);
        gl_FragDepth = clamp((cp.z / cp.w) * 0.5 + 0.5, 0.0, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  capMat.clippingPlanes = [clip];

  let disposed = false;
  // setting the model up is split into short steps with a break between them (a phone stays responsive);
  // the cup stays hidden until all of it is done
  const pause = () => new Promise((r) => setTimeout(r, 0));
  startMeshoptWorkers();
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(url, async (gltf) => {
    if (disposed) return;
    const model = gltf.scene; model.position.set(0, -0.075, 0);
    pivot.visible = false; pivot.add(model);
    model.traverse((m) => {
      if (!m.isMesh) return;
      m.frustumCulled = false;
      const name = m.name || m.parent?.name || '';
      const clipped = /Coffee|Bubbles/.test(name) || /Coffee|Bubbles/.test(m.material?.name || '');
      if (clipped) { m.material = m.material.clone(); m.material.clippingPlanes = [clip]; }
      if (m.material?.name === 'Web_Coffee') state.coffee = m;
      // lighten the coffee (and the bubbles sitting on it) without touching the cup, logo or ice
      if (/Web_Coffee|Web_Bubble/.test(m.material?.name || '')) m.material.color.multiplyScalar(o.coffeeBrightness);
      if (m.material?.transmission > 0 && m.material.side === THREE.DoubleSide) ignoreSideFlips(m.material);
    });
    // drop the coffee's own flat top: the cap draws the surface from now on (so it can tilt)
    if (state.coffee) {
      const g = state.coffee.geometry.clone(), p = g.attributes.position, idx = g.index.array, keep = [];
      for (let i = 0; i < idx.length; i += 3) {
        const top = [0, 1, 2].every((k) => p.getY(idx[i + k]) > LEVEL - 0.0004);
        if (!top) keep.push(idx[i], idx[i + 1], idx[i + 2]);
      }
      g.setIndex(keep);
      // raise the old top edge up to the inside of the lid, and close it with a ceiling disc
      const TOPY = LID_IN - 0.0004, RT = innerR(TOPY);
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > LEVEL - 0.0004) {
          const r = Math.hypot(p.getX(i), p.getZ(i)) || 1;
          p.setXYZ(i, p.getX(i) * RT / r, TOPY, p.getZ(i) * RT / r);
        }
      }
      const SEG = 72, base = p.count, extra = SEG + 1;
      const merged = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(g.attributes)) {
        const isz = attr.itemSize, arr = new Float32Array((attr.count + extra) * isz);
        for (let i = 0; i < attr.count; i++) for (let c = 0; c < isz; c++) arr[i * isz + c] = attr.getComponent(i, c);
        for (let k = 0; k < extra; k++) {
          const a = (k / SEG) * Math.PI * 2, rr = k === SEG ? 0 : RT, x = rr * Math.cos(a), z = rr * Math.sin(a), o2 = (base + k) * isz;
          if (name === 'position') { arr[o2] = x; arr[o2 + 1] = TOPY; arr[o2 + 2] = z; }
          else if (name === 'normal') { arr[o2] = 0; arr[o2 + 1] = 1; arr[o2 + 2] = 0; }
          else if (name === 'uv') { arr[o2] = 0.33 + x / 0.16; arr[o2 + 1] = 0.40 + z / 0.16; }
        }
        merged.setAttribute(name, new THREE.BufferAttribute(arr, isz));
      }
      const idx2 = keep.slice();
      for (let k = 0; k < SEG; k++) idx2.push(base + SEG, base + (k + 1) % SEG, base + k);   // ceiling, facing up (outward)
      merged.setIndex(idx2); merged.computeBoundingSphere();
      g.dispose(); state.coffee.geometry = merged;
      const gCap = merged;
      capMat.uniforms.uMap.value = state.coffee.material.map;
      state.cap = new THREE.Mesh(gCap, capMat); state.cap.frustumCulled = false; state.coffee.parent.add(state.cap);
      state.cap.position.copy(state.coffee.position); state.cap.quaternion.copy(state.coffee.quaternion); state.cap.scale.copy(state.coffee.scale);
    }
    await pause(); if (disposed) return;
    state.topper = model.getObjectByName('StayCup_Topper');
    if (state.topper) state.topperY0 = state.topper.position.y;
    for (let k = 1; k <= 8; k++) {
      const n = model.getObjectByName(`StayCup_Ice_0${k}`);
      if (!n) continue;
      const ice = { node: n, rest: n.position.clone(), restQ: n.quaternion.clone(), ph: k * 2.1, top: k <= 3,
                    off: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), hull: hullPoints(n.geometry) };
      (ice.top ? state.topIce : state.wallIce).push(ice);
    }
    await pause(); if (disposed) return;
    state.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      await pause(); if (disposed) return;      // binding a clip to the model's parts is the slow bit: one clip per step
      const a = state.mixer.clipAction(clip);
      if (clip.name === 'IceIdle') {            // wall ice keeps its idle drift; floating ice is driven by the surface below
        clip.tracks = clip.tracks.filter((t) => !/StayCup_Ice_0[1-3]/.test(t.name));
      }
      a.play();
    }
    // let the graphics card prepare the cup's materials in the background first (no page freeze), then show it
    // the scene clock restarts at 0 when the cup appears, so its first frame is always the same pose
    // (the ice's idle wobble follows this clock; the hero's still image is rendered at time 0)
    const show = () => { if (disposed) return; pivot.visible = true; state.time = 0; state.ready = true; ratio.grace(1000); if (o.onReady) o.onReady(); };
    // (the shaders depend on the lighting, so it has to be in place first)
    lightReady.then(pause).then(() => {
      if (disposed) return;
      if (renderer.compileAsync) warmUp(model).then(show, show);
      else show();
    });
  });

  // Prepares every shader version the cup's first frame will use, all at once (the graphics card compiles them
  // side by side, off the page's main thread), and resolves when all of them are ready. compileAsync on its own
  // misses three kinds, which then compiled on the first frame (a 1–3.5 s freeze on a first visit):
  // - the see-through plastic first draws what's behind it into an off-screen image: no tone mapping there,
  //   and the plastic's back faces are drawn back-side-only in that pass;
  // - the coffee, bubbles and coffee surface are cut by the clipping plane, but three.js only prepares a shader
  //   for "clipped" after it has drawn something clipped. So it first draws one invisible clipped dot.
  function warmUp(model) {
    const warm = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    const plain = [], clipped = [], twoSidedGlass = new Set();
    model.traverse((m) => {
      if (!m.isMesh) return;
      (m.material.clippingPlanes?.length ? clipped : plain).push(m);
      if (m.material.transmission > 0 && m.material.side === THREE.DoubleSide) twoSidedGlass.add(m.material);
    });
    if (state.cap) clipped.push(state.cap);
    const compile = (meshes, target) => {
      renderer.setRenderTarget(target);
      for (const m of meshes) renderer.compile(m, camera, scene);
      renderer.setRenderTarget(null);
    };
    // 1) clipped parts: draw one invisible clipped dot so three.js switches to "1 clipping plane", then prepare them.
    //    (The dot goes first: drawing waits for everything already queued, so it should only wait for its own tiny shader.)
    const dotMat = new THREE.MeshBasicMaterial({ clippingPlanes: [clip], colorWrite: false, depthWrite: false });
    const dot = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), dotMat);
    dot.frustumCulled = false;
    renderer.setRenderTarget(warm); renderer.render(new THREE.Scene().add(dot), camera); renderer.setRenderTarget(null);
    compile(clipped, null);
    compile(clipped, warm);
    // back to "no clipping planes" (every draw starts there), without drawing anything
    renderer.setRenderTarget(warm); renderer.render(new THREE.Scene(), camera); renderer.setRenderTarget(null);
    // 2) plain parts: screen, off-screen, and the glass back faces off-screen
    compile(plain, null);
    compile(plain, warm);
    for (const m of twoSidedGlass) m.side = THREE.BackSide;
    compile(plain.filter((m) => twoSidedGlass.has(m.material)), warm);
    for (const m of twoSidedGlass) m.side = THREE.DoubleSide;
    // 3) meanwhile, hand the textures to the graphics card one per frame (all at once they stall the first frame),
    //    then wait until it reports every shader ready (checked every 10 ms, like three's compileAsync)
    const textures = new Set();
    for (const m of [...plain, ...clipped]) for (const v of Object.values(m.material)) if (v && v.isTexture) textures.add(v);
    const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
    return (async () => {
      for (const tex of textures) { if (disposed) break; renderer.initTexture(tex); await nextFrame(); }
      await new Promise((resolve) => {
        const check = () => (disposed || renderer.info.programs.every((p) => p.isReady()) ? resolve() : setTimeout(check, 10));
        check();
      });
      warm.dispose(); dot.geometry.dispose(); dotMat.dispose();
    })();
  }

  // ---- input: drag to tip the cup, hover to spin the topper ----
  const el = renderer.domElement; let dragging = false, px = 0, py = 0;
  const camUp = new THREE.Vector3(), camRight = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
  function turn(dx, dy) {
    // left/right drag tips the cup sideways (like grabbing it and tilting), up/down tips it towards / away from you
    camRight.setFromMatrixColumn(camera.matrixWorld, 0); camUp.setFromMatrixColumn(camera.matrixWorld, 2);
    tmpQ.setFromAxisAngle(camUp, -dx * o.dragSpeed); state.q.premultiply(tmpQ);
    tmpQ.setFromAxisAngle(camRight, dy * o.dragSpeed); state.q.premultiply(tmpQ);
    state.q.normalize(); state.lastInput = state.time;
  }
  // only the cup itself grabs: the drawing area is a square much wider than the cup (room to tip it over), so a
  // press is checked against the cup's real shape (and grabMargin px around it), not the whole area
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2(), hits = [];
  function onCup(x, y, margin = o.grabMargin) {
    if (!state.ready) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const pts = margin > 0 ? [[0, 0], [margin, 0], [-margin, 0], [0, margin], [0, -margin]] : [[0, 0]];
    for (const [ox, oy] of pts) {
      ndc.set(((x + ox - r.left) / r.width) * 2 - 1, -((y + oy - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      hits.length = 0;
      if (raycaster.intersectObject(pivot, true, hits).length) return true;
    }
    return false;
  }
  // fling: remember the drag speed (px per second), and keep turning with it after the pointer is released
  const dragV = new THREE.Vector2(); let lastMoveT = 0, dragDist = 0;
  // a finger on the cup: not a drag yet. Sideways first = turn the cup; up/down first = let the page scroll
  let pending = false, sx = 0, sy = 0;
  const onDown = (e) => {
    if (!onCup(e.clientX, e.clientY)) return;   // pressed beside the cup: not ours (a swipe there just scrolls the page)
    cancelNudge();                          // a press always wins over a nudge in progress
    state.flingV.set(0, 0);                 // a press on the cup catches a flick that's still turning it
    px = e.clientX; py = e.clientY; sx = px; sy = py; dragV.set(0, 0); lastMoveT = performance.now(); dragDist = 0;
    if (e.pointerType === 'mouse') startDrag(e);
    else pending = true;
  };
  function startDrag(e) {
    pending = false; wake(); dragging = true; state.flingV.set(0, 0);
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    el.style.cursor = 'grabbing';
  }
  const onMove = (e) => {
    if (pending) {
      const ax = Math.abs(e.clientX - sx), ay = Math.abs(e.clientY - sy);
      if (ax + ay < o.touchSlop) return;
      if (ay >= ax) { pending = false; return; }   // up/down: the page scrolls, the cup stays put
      startDrag(e);                         // sideways: it's a drag (from where the finger is now, so nothing jumps)
      px = e.clientX; py = e.clientY; lastMoveT = performance.now();
      return;
    }
    if (!dragging) {
      // mouse over the drawing area: the grab hand only over the cup itself (checked at most every 80 ms)
      if (e.pointerType === 'mouse' && performance.now() - lastHoverCheck > 80) {
        lastHoverCheck = performance.now();
        el.style.cursor = onCup(e.clientX, e.clientY) ? 'grab' : '';
      }
      return;
    }
    const dx = e.clientX - px, dy = e.clientY - py, now = performance.now(), dts = Math.max(1, now - lastMoveT) / 1000;
    turn(dx, dy); px = e.clientX; py = e.clientY;
    // a real drag (moved more than 6 px, not just a tap): tell the page once per drag (o.onDrag)
    if (dragDist <= 6 && (dragDist += Math.abs(dx) + Math.abs(dy)) > 6 && o.onDrag) o.onDrag();
    dragV.lerp(new THREE.Vector2(dx / dts, dy / dts), 0.5); lastMoveT = now;   // smoothed, so one jittery event doesn't decide the flick
  };
  let lastHoverCheck = 0;
  const onUp = (e) => {
    pending = false;
    if (dragging && e.type === 'pointerup' && o.fling && !reduceMotion && performance.now() - lastMoveT < 90) {   // held still before letting go = no flick
      state.flingV.copy(dragV).clampLength(0, 2200);
    }
    if (!dragging) return;
    dragging = false; el.style.cursor = e.pointerType === 'mouse' ? 'grab' : ''; try { el.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  // desktop mouse lean: where the mouse is on the page, relative to the cup (-1…1 across the window)
  const canLean = o.mouseLean && typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches
    && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onWinMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    if (state.idle) wake();
    const r = el.getBoundingClientRect();
    state.mouse.set(
      THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1),
      THREE.MathUtils.clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1),
    );
  };
  const onWinLeave = () => state.mouse.set(0, 0);
  const onEnter = () => { state.hovering = true; wake(); }, onLeave = () => { state.hovering = false; wake(); };
  el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerenter', onEnter); el.addEventListener('pointerleave', onLeave);
  if (canLean) { window.addEventListener('pointermove', onWinMove, { passive: true }); document.documentElement.addEventListener('pointerleave', onWinLeave); }

  // ---- phone tilt (gyroscope) ----
  // the cup leans with the phone. The way the phone is being held slowly becomes the new "straight",
  // so the cup always comes back upright and reacts to movement, not to the angle you happen to hold it at.
  const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tilt = { base: null, raw: { b: 0, g: 0 }, cur: { b: 0, g: 0 } };
  const onOrient = (e) => {
    if (e.beta == null || e.gamma == null) return;
    // turn the reading so "left/right" and "towards/away" match the screen, also in landscape
    const ang = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * Math.PI / 180;
    const g = e.gamma * Math.cos(ang) + e.beta * Math.sin(ang), b = e.beta * Math.cos(ang) - e.gamma * Math.sin(ang);
    tilt.raw.b = b; tilt.raw.g = g;
    if (!tilt.base) tilt.base = { b, g };
  };
  function startTilt() {
    if (state.tiltOn || reduceMotion || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return state.tiltOn;
    window.addEventListener('deviceorientation', onOrient); state.tiltOn = true; return true;
  }
  // switch tilt on by itself where no permission is needed (Android / Chrome). Where the browser would ask the
  // visitor first (iPhone / iPad), do nothing: no button, no pop-up; the cup is turned by dragging only there.
  if (o.tilt && typeof window !== 'undefined' && 'DeviceOrientationEvent' in window
      && typeof window.DeviceOrientationEvent.requestPermission !== 'function') startTilt();
  const tiltAxisF = new THREE.Vector3(), tiltAxisR = new THREE.Vector3(), tq = new THREE.Quaternion();
  function updateTilt(dt) {
    if (!state.tiltOn || !tilt.base) { state.qTilt.slerp(new THREE.Quaternion(), 1 - Math.exp(-dt * 4)); return; }
    const rc = 1 - Math.exp(-dt / Math.max(0.1, o.tiltRecenter));
    tilt.base.b += (tilt.raw.b - tilt.base.b) * rc; tilt.base.g += (tilt.raw.g - tilt.base.g) * rc;
    const lim = o.tiltMax, sm = 1 - Math.exp(-dt * 10);                 // smooth out sensor noise
    tilt.cur.g += (THREE.MathUtils.clamp((tilt.raw.g - tilt.base.g) * o.tiltStrength, -lim, lim) - tilt.cur.g) * sm;
    tilt.cur.b += (THREE.MathUtils.clamp((tilt.raw.b - tilt.base.b) * o.tiltStrength, -lim, lim) - tilt.cur.b) * sm;
    tiltAxisR.setFromMatrixColumn(camera.matrixWorld, 0); tiltAxisF.setFromMatrixColumn(camera.matrixWorld, 2);
    // phone rolled right -> the world tips left on screen, so the cup leans as if gravity moved
    state.qTilt.setFromAxisAngle(tiltAxisF, THREE.MathUtils.degToRad(tilt.cur.g));
    tq.setFromAxisAngle(tiltAxisR, THREE.MathUtils.degToRad(-tilt.cur.b)); state.qTilt.premultiply(tq);
  }

  // ---- desktop mouse lean ----
  // the cup turns its label towards the mouse and leans its top towards it, smoothly (the coffee sloshes along)
  const leanAxisF = new THREE.Vector3(), leanAxisR = new THREE.Vector3(), lq = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0);
  function updateMouseLean(dt) {
    const target = canLean ? state.mouse : new THREE.Vector2();
    state.mouseCur.lerp(target, 1 - Math.exp(-dt * 4));
    const mx = state.mouseCur.x, my = state.mouseCur.y, D = THREE.MathUtils.degToRad;
    leanAxisR.setFromMatrixColumn(camera.matrixWorld, 0); leanAxisF.setFromMatrixColumn(camera.matrixWorld, 2);
    state.qMouse.setFromAxisAngle(yAxis, D(mx * o.mouseTurnDeg));                  // turn: label follows the mouse
    lq.setFromAxisAngle(leanAxisF, D(-mx * o.mouseLeanDeg)); state.qMouse.premultiply(lq);   // mouse right -> top leans right
    lq.setFromAxisAngle(leanAxisR, D(my * o.mouseLeanDeg * 0.7)); state.qMouse.premultiply(lq); // mouse below -> top leans towards you
  }

  // ---- nudge: a hint that the cup can be dragged ----
  // nudge() turns the cup a little to the left (the way a drag to the left tips it) and eases it back, as if an
  // invisible hand gave it a push. It is its own layer on top of the drag, like phone tilt and mouse lean, and
  // eases through the same kind of smoothing, so it never jumps and the coffee and ice react to it as usual.
  // It never fights the visitor: a press on the cup ends it at once (cancelNudge: the lean it has at that moment
  // is handed to the drag, so nothing snaps, and the usual ease-back-upright takes over). Phone tilt simply adds on top.
  const nudgeAxis = new THREE.Vector3(), smoothstep = (t) => t * t * (3 - 2 * t);
  let nudging = null, nudgeAmt = 0;         // the nudge being played; how far the cup is turned by it now (radians)
  function endNudge(finished) { if (nudging) { const n = nudging; nudging = null; n.done(finished); } }
  /** angle: degrees to the left (negative: right). duration: seconds out and back. ease: 0..1 -> 0..1.
   *  Resolves true when it played to the end, false when it was cut short (or couldn't play). */
  function nudge({ angle = 10, duration = 1.4, ease = smoothstep } = {}) {
    endNudge(false);
    if (reduceMotion || !state.ready || dragging) return Promise.resolve(false);
    return new Promise((done) => {
      nudging = { t: 0, duration: Math.max(0.2, duration), angle: THREE.MathUtils.degToRad(angle), ease, done };
      wake(duration * 1000 + 1500);         // full frame rate for the whole nudge and its settling
    });
  }
  function cancelNudge() {
    if (nudgeAmt !== 0) {
      state.q.premultiply(state.qNudge).normalize(); state.qNudge.identity(); nudgeAmt = 0;
      state.lastInput = state.time;         // counts as input: ease-back-upright waits as after a drag
    }
    endNudge(false);
  }
  function updateNudge(dt) {
    let target = 0;
    if (nudging) {
      // out over the first 40%, back over the rest (a push, then a slower settle)
      nudging.t += dt; const u = Math.min(1, nudging.t / nudging.duration), e = nudging.ease;
      target = nudging.angle * (u < 0.4 ? e(u / 0.4) : 1 - e((u - 0.4) / 0.6));
      if (u >= 1) endNudge(true);
    }
    nudgeAmt += (target - nudgeAmt) * (1 - Math.exp(-dt * 9));
    if (!nudging && Math.abs(nudgeAmt) < 1e-5) nudgeAmt = 0;
    nudgeAxis.setFromMatrixColumn(camera.matrixWorld, 2);
    state.qNudge.setFromAxisAngle(nudgeAxis, nudgeAmt);
  }

  const ro = new ResizeObserver(() => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  });
  ro.observe(container);

  // ---- per-frame update ----
  const up = new THREE.Vector3(0, 1, 0), nW = new THREE.Vector3(), nL = new THREE.Vector3(), originW = new THREE.Vector3();
  const inv = new THREE.Matrix4(), dq = new THREE.Quaternion(), prevOmega = new THREE.Vector3(), v3 = new THREE.Vector3();
  function step(dt) {
    state.time += dt;
    if (!state.ready) return;
    state.mixer.update(dt);
    // fling: keep turning with the release speed, slowing down; turn() counts as input, so the
    // ease-back-upright below only starts returnDelay seconds after the flick has died out
    if (!dragging && state.flingV.lengthSq() > 0) {
      turn(state.flingV.x * dt, state.flingV.y * dt);
      state.flingV.multiplyScalar(Math.exp(-dt * o.flingFriction));
      if (state.flingV.lengthSq() < 3600) state.flingV.set(0, 0);      // below ~60 px/s: stop
    }
    // ease back upright after the user lets go
    if (o.autoReturn && !dragging && state.time - state.lastInput > o.returnDelay) {
      state.q.slerp(new THREE.Quaternion(), 1 - Math.exp(-dt * o.returnSpeed));
    }
    updateTilt(dt);
    updateMouseLean(dt);
    updateNudge(dt);
    // phone tilt + mouse lean + nudge on top of the drag
    state.qShown.copy(state.qTilt).multiply(state.qMouse).multiply(state.qNudge).multiply(state.q);
    pivot.quaternion.copy(state.qShown);
    // angular velocity of the cup -> pushes the coffee around (slosh)
    dq.copy(state.lastQ).invert().premultiply(state.qShown);
    const ang = 2 * Math.acos(Math.min(1, Math.abs(dq.w)));
    const axis = v3.set(dq.x, dq.y, dq.z); if (axis.lengthSq() > 1e-12) axis.normalize(); if (dq.w < 0) axis.negate();
    state.omega.copy(axis).multiplyScalar(dt > 0 ? ang / dt : 0);
    const alpha = prevOmega.clone().sub(state.omega);                 // sudden stop / start
    prevOmega.copy(state.omega); state.lastQ.copy(state.qShown);
    const push = new THREE.Vector3().crossVectors(alpha, up).multiplyScalar(o.sloshGain);
    const w0 = 2 * Math.PI * o.sloshFreq, k = w0 * w0, c = 2 * o.sloshDamping * w0;
    state.sloshV.x += (-k * state.slosh.x - c * state.sloshV.x) * dt + push.x;
    state.sloshV.y += (-k * state.slosh.y - c * state.sloshV.y) * dt + push.z;
    state.slosh.addScaledVector(state.sloshV, dt);
    state.slosh.clampLength(0, 0.6);
    // liquid "up" in the world, then the surface height that keeps the volume
    nW.set(state.slosh.x, 1, state.slosh.y).normalize();
    const model = pivot.children[0]; pivot.updateMatrixWorld(true);
    inv.copy(model.matrixWorld).invert();
    nL.copy(nW).transformDirection(inv);
    const theta = Math.acos(THREE.MathUtils.clamp(nL.y, -1, 1));
    const off = levelFor(table, theta) + 0.0002;
    // local plane: nL·p = off   ->   world plane: nW·x = off + nW·(world position of the model origin)
    originW.setFromMatrixPosition(model.matrixWorld);
    const cW = off + nW.dot(originW);
    clip.normal.copy(nW).negate(); clip.constant = cW;
    capMat.uniforms.uN.value.copy(nW); capMat.uniforms.uC.value = cW;
    if (state.cap) capMat.uniforms.uInv.value.copy(state.cap.matrixWorld).invert();
    // ---- ice reacts to the cup being moved ----
    // the cup's spin in its own space; a sudden change (start / stop of a drag) throws the ice the other way
    const qInv = state.qShown.clone().invert();
    state.omegaL.copy(state.omega).applyQuaternion(qInv);
    const alphaL = state.omegaL.clone().sub(state.prevOmegaL).divideScalar(Math.max(dt, 1e-3));
    state.prevOmegaL.copy(state.omegaL);
    const gL = new THREE.Vector3(0, -1, 0).applyQuaternion(qInv);      // gravity as the cup sees it
    const sloshL = new THREE.Vector3(state.sloshV.x, 0, state.sloshV.y).applyQuaternion(qInv);
    const wN = 2 * Math.PI * 1.1, kS = wN * wN, cS = 2 * 0.28 * wN;     // springy, a couple of bounces, then settles
    const R = o.iceReaction;
    const tmp = new THREE.Vector3(), arm = new THREE.Vector3();
    const kick = (ice, a, limit, keepOnWall) => {
      ice.vel.addScaledVector(a, dt);
      ice.vel.addScaledVector(ice.off, -kS * dt).addScaledVector(ice.vel, -cS * dt);
      ice.off.addScaledVector(ice.vel, dt);
      if (keepOnWall) {                                                   // wall ice can only slide along the wall
        const radial = tmp.set(ice.rest.x, 0, ice.rest.z).normalize();
        const rn = ice.off.dot(radial); ice.off.addScaledVector(radial, -rn);
        const rv = ice.vel.dot(radial); ice.vel.addScaledVector(radial, -rv);
      }
      if (ice.off.length() > limit) { ice.off.setLength(limit); ice.vel.multiplyScalar(0.5); }
    };
    for (const ice of state.topIce) {
      arm.copy(ice.rest).sub(new THREE.Vector3(0, 0.075, 0));
      const a = new THREE.Vector3().crossVectors(alphaL, arm).multiplyScalar(-0.12 * R);  // inertia: lags behind the cup
      a.addScaledVector(sloshL, 0.16 * R);                                                // carried by the sloshing coffee
      a.y = 0;
      kick(ice, a, 0.009, false);
      const rest = ice.rest, sink = LEVEL - rest.y;
      const bob = 0.0012 * Math.sin(state.time * 1.6 + ice.ph);
      const p = rest.clone().add(ice.off);
      const d = nL.dot(p) - off;
      ice.node.position.copy(p).addScaledVector(nL, -d - sink + bob);
      ice.node.position.y = THREE.MathUtils.clamp(ice.node.position.y, 0.012, LID_IN - 0.006);
      // tumble in the direction it is pushed, plus a slow idle turn
      const axis = tmp.set(ice.vel.z, 0, -ice.vel.x); const sp = axis.length();
      if (sp > 1e-6) ice.q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.normalize(), sp * dt * 60));
      ice.q.slerp(new THREE.Quaternion(), 1 - Math.exp(-dt * 1.5));
      const idle = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12 * Math.sin(state.time * 0.9 + ice.ph), 0.35 * Math.sin(state.time * 0.4 + ice.ph), 0.12 * Math.sin(state.time * 1.3 + ice.ph)));
      ice.node.quaternion.copy(ice.restQ).premultiply(idle).premultiply(ice.q);
    }
    for (const ice of state.wallIce) {
      arm.copy(ice.rest).sub(new THREE.Vector3(0, 0.075, 0));
      const a = new THREE.Vector3().crossVectors(alphaL, arm).multiplyScalar(-0.08 * R);
      a.addScaledVector(gL, 0.10 * R);                        // a little drift towards the low side
      kick(ice, a, 0.005, true);
      // the idle animation already placed the cube this frame; add the reaction on top
      ice.node.position.add(ice.off);
      const axis = tmp.set(ice.rest.x, 0, ice.rest.z).normalize();
      ice.node.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.clamp(ice.vel.y * 40, -0.25, 0.25)));
    }
    // ---- keep every part of every cube inside the cup (corners too, while it swings and tumbles) ----
    const vtx = new THREE.Vector3();
    const keepInside = (ice) => {
      const n = ice.node, h = ice.hull;
      for (let pass = 0; pass < 3; pass++) {
        let excess = 0, yTop = -1, yBot = 1;
        for (let i = 0; i < h.length; i += 3) {
          vtx.set(h[i], h[i + 1], h[i + 2]).applyQuaternion(n.quaternion).add(n.position);
          const lim = ice.top ? innerR(vtx.y) - 0.0008 : wallR(vtx.y) - 0.0001;    // floating ice stays off the wall; wall ice may press into the plastic but never through it
          excess = Math.max(excess, Math.hypot(vtx.x, vtx.z) - lim);
          yTop = Math.max(yTop, vtx.y); yBot = Math.min(yBot, vtx.y);
        }
        if (yTop > LID_IN - 0.001) n.position.y -= yTop - (LID_IN - 0.001);
        if (yBot < 0.003) n.position.y += 0.003 - yBot;
        if (excess <= 0) break;
        const rr = Math.hypot(n.position.x, n.position.z) || 1;
        n.position.x -= (n.position.x / rr) * (excess + 0.0002);
        n.position.z -= (n.position.z / rr) * (excess + 0.0002);
        const radial = vtx.set(n.position.x, 0, n.position.z).normalize();
        if (ice.off) ice.off.addScaledVector(radial, -(excess + 0.0002));          // remember the push, so it doesn't jitter
        if (ice.vel) { const rv = ice.vel.dot(radial); if (rv > 0) ice.vel.addScaledVector(radial, -1.3 * rv); }  // soft bounce off the wall
      }
    };
    // wall ice: hold it pressed to the wall at a steady depth (its outermost point always the same distance
    // inside the plastic), moved smoothly in or out, so it never dips behind the coffee or pokes through the cup
    const pressToWall = (ice) => {
      const n = ice.node, h = ice.hull;
      for (let pass = 0; pass < 2; pass++) {
        let most = -1;
        for (let i = 0; i < h.length; i += 3) {
          vtx.set(h[i], h[i + 1], h[i + 2]).applyQuaternion(n.quaternion).add(n.position);
          most = Math.max(most, Math.hypot(vtx.x, vtx.z) - (wallR(vtx.y) - 0.0003));
        }
        const rr = Math.hypot(n.position.x, n.position.z) || 1;
        const shift = THREE.MathUtils.clamp(most, -0.002, 0.004);
        n.position.x -= (n.position.x / rr) * shift; n.position.z -= (n.position.z / rr) * shift;
      }
    };
    // upright and settled: the floating ice's idle motion stays inside the cup, so its check isn't needed then.
    // The wall ice always runs: it's what holds each cube against the plastic (it moves them up to ~1 mm at rest).
    const upright = 2 * Math.acos(Math.min(1, Math.abs(state.qShown.w))) < 0.0175;   // within 1 degree
    if (!(upright && state.idle)) for (const ice of state.topIce) keepInside(ice);
    for (const ice of state.wallIce) pressToWall(ice);
    // topper: spin in place on hover (eases in and out)
    if (state.topper) {
      const e = 1 - Math.exp(-dt * 6);
      state.spin += ((state.hovering ? o.topperSpin : 0) - state.spin) * e;
      state.topper.rotation.y += state.spin * dt;
    }
    // settled? nothing dragged / flung / turning (drag, return, tilt, mouse lean), coffee and ice still, topper not spinning
    let iceV = 0;
    for (const ice of state.topIce) iceV = Math.max(iceV, ice.vel.lengthSq());
    for (const ice of state.wallIce) iceV = Math.max(iceV, ice.vel.lengthSq());
    const still = !dragging && state.flingV.lengthSq() === 0 && state.omega.lengthSq() < 0.0004 && iceV < 1e-6
      && state.sloshV.lengthSq() < 1e-4 && state.slosh.lengthSq() < 1e-5 && Math.abs(state.spin) < 0.01;
    state.calm = still ? state.calm + dt : 0;
    state.idle = state.calm > 0.4;
  }
  function render() { capMat.uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); renderer.render(scene, camera); }
  // THREE.Timer exists in newer three.js; older versions use THREE.Clock
  const timer = THREE.Timer ? new THREE.Timer() : null, clock = timer ? null : new THREE.Clock();
  // idle and settled: 30 frames a second is plenty. Full rate again on any input, and while the page
  // animates the cup's box (the hero entrance sends "stay:cup-boost" with its length in ms).
  let lastFrame = -1e9, fullUntil = 0;
  const wake = (ms = 0) => { state.calm = 0; state.idle = false; fullUntil = Math.max(fullUntil, performance.now() + ms); };
  const onBoost = (e) => wake(Number(e.detail) || 0);
  window.addEventListener('stay:cup-boost', onBoost);

  const loop = (t) => {
    const full = !(state.idle && performance.now() > fullUntil);
    if (!full && t - lastFrame < 1000 / 30 - 4) return;
    lastFrame = t;
    let dt; if (timer) { timer.update(t); dt = timer.getDelta(); } else dt = clock.getDelta();
    step(Math.min(dt, 1 / 20)); render();
    if (state.ready) ratio.frame(full);      // adaptive resolution (+ the fps for a debug label)
  };
  renderer.setAnimationLoop(loop);
  let io = null;
  if (o.pauseOffscreen && typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { if (timer) timer.reset && timer.reset(); else clock.getDelta(); ratio.pause(); renderer.setAnimationLoop(loop); }
      else renderer.setAnimationLoop(null);
    });
    io.observe(container);
  }

  return {
    scene, camera, renderer, step, state, turn, render, iceCheck: () => { let worst = -1; const v = new THREE.Vector3(); for (const ice of [...state.topIce, ...state.wallIce]) { const p = ice.node.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyQuaternion(ice.node.quaternion).add(ice.node.position); worst = Math.max(worst, Math.hypot(v.x, v.z) - wallR(v.y), v.y - LID_IN); } } return worst; },
    debug: () => ({ c: clip.constant, n: clip.normal.toArray(), table0: table[0], table90: table[90], table180: table[180] }),
    setRotation(q) { state.q.copy(q); state.lastQ.copy(state.qTilt).multiply(q); state.lastInput = state.time; },
    nudge, cancelNudge,                     // the "you can drag me" hint (see above)
    // after letting go: seconds the cup holds its tilt, and how fast it then eases back upright (no restart needed)
    setReturn(delay, speed) { if (delay >= 0) o.returnDelay = delay; if (speed > 0) o.returnSpeed = speed; },
    boost: (ms) => wake(ms),                // full frame rate for the next ms (e.g. while the page animates the cup's box)
    // what it draws at right now: pixel ratio (after any adaptive step) and frames per second (for a debug label)
    stats: ratio.stats,
    dispose() {
      disposed = true; endNudge(false);
      renderer.setAnimationLoop(null); ro.disconnect(); if (io) io.disconnect(); window.removeEventListener('deviceorientation', onOrient);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerenter', onEnter); el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onWinMove); document.documentElement.removeEventListener('pointerleave', onWinLeave);
      window.removeEventListener('stay:cup-boost', onBoost);
      renderer.dispose(); if (pmrem) pmrem.dispose(); if (bakedLight) bakedLight.dispose(); el.remove();
    },
  };
}
