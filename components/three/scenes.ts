// Both 3D scenes through one module, so the browser downloads three.js once.
// (Loaded separately, each scene got its own ~163 KB copy of three.js; both are on the homepage.)
// Import it lazily: dynamic(() => import("@/components/three/scenes").then((m) => m.StayCup), { ssr: false })
export { default as StayCup } from "./StayCup"
export { default as V60FilmScene } from "./V60FilmScene"
