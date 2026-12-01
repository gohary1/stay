import type { NextConfig } from "next"

const dev = process.env.NODE_ENV === "development"

/**
 * Content-Security-Policy: the browser only runs/loads what's listed here.
 * - 'unsafe-inline' scripts: the preloader's inline scripts and Next's page data are inline (static pages, so no nonces).
 * - 'wasm-unsafe-eval': the 3D models are meshopt-compressed; their decoder is WebAssembly.
 * - blob: images/fetch/workers: the GLB's textures are unpacked into blob: URLs, which three.js fetches.
 * - dev only: 'unsafe-eval' (React's dev tools) and ws: (hot reload).
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' blob:${dev ? " ws: wss:" : ""}`,
  "media-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  // browsers only honour this over https (Vercel also adds it)
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // keep accelerometer/gyroscope allowed: the cup tilts with the phone
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
  { key: "X-Frame-Options", value: "DENY" },
]

const nextConfig: NextConfig = {
  // Dev only: let devices on the local network (e.g. a phone) load the dev server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  // don't advertise "X-Powered-By: Next.js"
  poweredByHeader: false,
  // all images are local (public/images); no remote hosts for the image optimizer
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default nextConfig
