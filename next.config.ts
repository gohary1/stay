import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Dev only: let devices on the local network (e.g. a phone) load the dev server.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "videos.pexels.com" },
      { protocol: "https", hostname: "cdn.pixabay.com" },
    ],
  },
}

export default nextConfig
