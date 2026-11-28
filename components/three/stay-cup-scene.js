// Stay iced cup – interactive scene (plain three.js, framework-free).
// - Drag the cup to turn it in any direction (it eases back upright after you let go).
// - The coffee stays level with the ground, sloshes when you move it, and keeps its volume (upside down too).
// - Bubbles keep playing (CoffeeIdle); floating ice rides on the coffee surface; wall ice stays pressed to the wall.
// - Hovering the cup spins the paper topper in place.
// - Flick and let go: the cup keeps turning, slows down, then eases back upright (fling).
// - Desktop: the cup leans and turns a little towards the mouse, wherever it is on the page (mouseLean).
// (fling + mouseLean + meshopt decoder were added in the stay. repo — copy them into the Blender export copy too.)
//
// usage:  const app = createStayCup(containerElement, '/models/stay_cup_animated.glb', { background: '#FCFCE4' });
//         ...  app.dispose();

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'; // opens meshopt-compressed GLBs (added in the repo, not yet in F:\blender\stay_cup\web)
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

// For every tilt angle, where must the flat surface sit so the coffee keeps the same volume?
// (sample points inside the cup once, then take the right percentile along the tilted "up" direction)
// Same result as sorting all 40,000 values for each of the 181 angles, ~35x faster (was a ~5 s page freeze):
// typed arrays + quickselect, which finds the one percentile value without a full sort.
function buildLevelTable() {
  const n = 40000, X = new Float64Array(n), Y = new Float64Array(n); let m = 0, seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  while (m < n) {
    const y = rnd() * LID_IN, x = (rnd() * 2 - 1) * R_TOP, z = (rnd() * 2 - 1) * R_TOP;
    if (x * x + z * z < innerR(y) ** 2 && y > 0.0012) { X[m] = x; Y[m] = y; m++; }
  }
  let below = 0; for (let i = 0; i < n; i++) if (Y[i] < LEVEL) below++;
  const k = Math.min(n - 1, Math.floor((below / n) * n)), d = new Float64Array(n), table = [];
  const select = (a, k) => {
    let lo = 0, hi = a.length - 1;
    while (hi > lo) {
      const p = a[(lo + hi) >> 1]; let i = lo, j = hi;
      while (i <= j) { while (a[i] < p) i++; while (a[j] > p) j--; if (i <= j) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; j--; } }
      if (k <= j) hi = j; else if (k >= i) lo = i; else break;
    }
    return a[k];
  };
  for (let deg = 0; deg <= 180; deg++) {
    const a = (deg * Math.PI) / 180, nx = Math.sin(a), ny = Math.cos(a);
    for (let i = 0; i < n; i++) d[i] = nx * X[i] + ny * Y[i];
    table.push(select(d, k));
  }
  return table;
}
function levelFor(table, theta) {           // theta: angle between liquid "up" and cup axis
  const f = Math.min(180, Math.max(0, (theta * 180) / Math.PI)), i = Math.floor(f), t = f - i;
  return table[i] * (1 - t) + table[Math.min(180, i + 1)] * t;
}

export function createStayCup(container, url, opts = {}) {
  const o = {
    background: '#FCFCE4', autoReturn: true, returnDelay: 1.2, dragSpeed: 0.008,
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
    pauseOffscreen: true,                   // stop drawing while the cup is scrolled out of view (saves battery)
    fling: true,                            // keep turning after a flick, then ease back upright
    flingFriction: 3,                       // how fast the flick slows down (higher = stops sooner)
    mouseLean: true,                        // desktop: lean + turn towards the mouse anywhere on the page
    mouseLeanDeg: 14,                       // most the cup leans towards the mouse, in degrees
    mouseTurnDeg: 28,                       // most the cup turns (label follows the mouse), in degrees
    ...opts,
  };
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: o.background == null });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = o.exposure;
  renderer.localClippingEnabled = true;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:' + o.touchAction + ';cursor:grab';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  if (o.background != null) scene.background = new THREE.Color(o.background);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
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
    q: new THREE.Quaternion(), qShown: new THREE.Quaternion(), qTilt: new THREE.Quaternion(), qMouse: new THREE.Quaternion(), tiltOn: false,
    flingV: new THREE.Vector2(), mouse: new THREE.Vector2(), mouseCur: new THREE.Vector2(), qVel: new THREE.Vector3(), lastQ: new THREE.Quaternion(), omega: new THREE.Vector3(),
    slosh: new THREE.Vector2(), sloshV: new THREE.Vector2(), lastInput: -1e9, hovering: false, spin: 0, time: 0, wallIce: [], omegaL: new THREE.Vector3(), prevOmegaL: new THREE.Vector3(),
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

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(url, (gltf) => {
    const model = gltf.scene; model.position.set(0, -0.075, 0); pivot.add(model);
    model.traverse((m) => {
      if (!m.isMesh) return;
      m.frustumCulled = false;
      const name = m.name || m.parent?.name || '';
      const clipped = /Coffee|Bubbles/.test(name) || /Coffee|Bubbles/.test(m.material?.name || '');
      if (clipped) { m.material = m.material.clone(); m.material.clippingPlanes = [clip]; }
      if (m.material?.name === 'Web_Coffee') state.coffee = m;
      // lighten the coffee (and the bubbles sitting on it) without touching the cup, logo or ice
      if (/Web_Coffee|Web_Bubble/.test(m.material?.name || '')) m.material.color.multiplyScalar(o.coffeeBrightness);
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
    state.topper = model.getObjectByName('StayCup_Topper');
    if (state.topper) state.topperY0 = state.topper.position.y;
    for (let k = 1; k <= 8; k++) {
      const n = model.getObjectByName(`StayCup_Ice_0${k}`);
      if (!n) continue;
      const ice = { node: n, rest: n.position.clone(), restQ: n.quaternion.clone(), ph: k * 2.1, top: k <= 3,
                    off: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion() };
      (ice.top ? state.topIce : state.wallIce).push(ice);
    }
    state.mixer = new THREE.AnimationMixer(model);
    for (const clip of gltf.animations) {
      const a = state.mixer.clipAction(clip);
      if (clip.name === 'IceIdle') {            // wall ice keeps its idle drift; floating ice is driven by the surface below
        clip.tracks = clip.tracks.filter((t) => !/StayCup_Ice_0[1-3]/.test(t.name));
      }
      a.play();
    }
    state.ready = true;
    if (o.onReady) o.onReady();
  });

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
  // fling: remember the drag speed (px per second), and keep turning with it after the pointer is released
  const dragV = new THREE.Vector2(); let lastMoveT = 0;
  const onDown = (e) => {
    dragging = true; px = e.clientX; py = e.clientY; dragV.set(0, 0); state.flingV.set(0, 0); lastMoveT = performance.now();
    el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing';
  };
  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - px, dy = e.clientY - py, now = performance.now(), dts = Math.max(1, now - lastMoveT) / 1000;
    turn(dx, dy); px = e.clientX; py = e.clientY;
    dragV.lerp(new THREE.Vector2(dx / dts, dy / dts), 0.5); lastMoveT = now;   // smoothed, so one jittery event doesn't decide the flick
  };
  const onUp = (e) => {
    if (dragging && o.fling && !reduceMotion && performance.now() - lastMoveT < 90) {   // held still before letting go = no flick
      state.flingV.copy(dragV).clampLength(0, 2200);
    }
    dragging = false; el.style.cursor = 'grab'; try { el.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  // desktop mouse lean: where the mouse is on the page, relative to the cup (-1…1 across the window)
  const canLean = o.mouseLean && typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches
    && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onWinMove = (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    state.mouse.set(
      THREE.MathUtils.clamp((e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2), -1, 1),
      THREE.MathUtils.clamp((e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2), -1, 1),
    );
  };
  const onWinLeave = () => state.mouse.set(0, 0);
  const onEnter = () => (state.hovering = true), onLeave = () => (state.hovering = false);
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
  // iPhone asks the visitor first, and only allows asking from inside a tap. Call this from a tap handler.
  async function enableTilt() {
    if (reduceMotion || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return false;
    const D = window.DeviceOrientationEvent;
    if (typeof D.requestPermission === 'function') {
      try { if ((await D.requestPermission()) !== 'granted') return false; } catch (_) { return false; }
    }
    needsTap = false; return startTilt();
  }
  // try to switch tilt on by itself. Android / Chrome: works straight away. iPhone: refuses without a tap,
  // so we remember that and the page shows a small button that calls enableTilt().
  let needsTap = false;
  (async () => {
    if (!o.tilt || reduceMotion || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const D = window.DeviceOrientationEvent;
    if (typeof D.requestPermission !== 'function') { startTilt(); return; }
    try { if ((await D.requestPermission()) === 'granted') { startTilt(); return; } } catch (_) {}
    needsTap = true; if (o.onTiltNeedsTap) o.onTiltNeedsTap();
  })();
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
      state.q.slerp(new THREE.Quaternion(), 1 - Math.exp(-dt * 2.2));
    }
    updateTilt(dt);
    updateMouseLean(dt);
    state.qShown.copy(state.qTilt).multiply(state.qMouse).multiply(state.q);   // phone tilt + mouse lean on top of the drag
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
      const n = ice.node, pos = n.geometry.attributes.position;
      for (let pass = 0; pass < 3; pass++) {
        let excess = 0, yTop = -1, yBot = 1;
        for (let i = 0; i < pos.count; i += 2) {
          vtx.fromBufferAttribute(pos, i).applyQuaternion(n.quaternion).add(n.position);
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
      const n = ice.node, pos = n.geometry.attributes.position;
      for (let pass = 0; pass < 2; pass++) {
        let most = -1;
        for (let i = 0; i < pos.count; i++) {
          vtx.fromBufferAttribute(pos, i).applyQuaternion(n.quaternion).add(n.position);
          most = Math.max(most, Math.hypot(vtx.x, vtx.z) - (wallR(vtx.y) - 0.0003));
        }
        const rr = Math.hypot(n.position.x, n.position.z) || 1;
        const shift = THREE.MathUtils.clamp(most, -0.002, 0.004);
        n.position.x -= (n.position.x / rr) * shift; n.position.z -= (n.position.z / rr) * shift;
      }
    };
    for (const ice of state.topIce) keepInside(ice);
    for (const ice of state.wallIce) pressToWall(ice);
    // topper: spin in place on hover (eases in and out)
    if (state.topper) {
      const e = 1 - Math.exp(-dt * 6);
      state.spin += ((state.hovering ? o.topperSpin : 0) - state.spin) * e;
      state.topper.rotation.y += state.spin * dt;
    }
  }
  function render() { capMat.uniforms.uVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); renderer.render(scene, camera); }
  // THREE.Timer exists in newer three.js; older versions use THREE.Clock
  const timer = THREE.Timer ? new THREE.Timer() : null, clock = timer ? null : new THREE.Clock();
  const loop = (t) => {
    let dt; if (timer) { timer.update(t); dt = timer.getDelta(); } else dt = clock.getDelta();
    step(Math.min(dt, 1 / 20)); render();
  };
  renderer.setAnimationLoop(loop);
  let io = null;
  if (o.pauseOffscreen && typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) { if (timer) timer.reset && timer.reset(); else clock.getDelta(); renderer.setAnimationLoop(loop); }
      else renderer.setAnimationLoop(null);
    });
    io.observe(container);
  }

  return {
    scene, camera, renderer, step, state, turn, render, iceCheck: () => { let worst = -1; const v = new THREE.Vector3(); for (const ice of [...state.topIce, ...state.wallIce]) { const p = ice.node.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyQuaternion(ice.node.quaternion).add(ice.node.position); worst = Math.max(worst, Math.hypot(v.x, v.z) - wallR(v.y), v.y - LID_IN); } } return worst; },
    debug: () => ({ c: clip.constant, n: clip.normal.toArray(), table0: table[0], table90: table[90], table180: table[180] }),
    setRotation(q) { state.q.copy(q); state.lastQ.copy(state.qTilt).multiply(q); state.lastInput = state.time; },
    enableTilt, tiltNeedsTap: () => needsTap && !state.tiltOn,
    dispose() {
      renderer.setAnimationLoop(null); ro.disconnect(); if (io) io.disconnect(); window.removeEventListener('deviceorientation', onOrient);
      el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp); el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerenter', onEnter); el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onWinMove); document.documentElement.removeEventListener('pointerleave', onWinLeave);
      renderer.dispose(); pmrem.dispose(); el.remove();
    },
  };
}
