import { ImageResponse } from "next/og"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { site } from "@/content/site"

/**
 * [ OG IMAGE ] — placeholder share card (cream + logo).
 * To use a real photo instead: delete this file and drop app/opengraph-image.jpg (1200×630).
 */
export const alt = site.seo.ogAlt
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default async function Image() {
  const logo = await readFile(join(process.cwd(), "public/images/brand/logo-mark.png"))
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#FCFCE4",
          color: "#3A1914",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={560} height={208} alt="" />
        <div style={{ marginTop: 40, fontSize: 28, letterSpacing: 7, fontWeight: 700 }}>{site.tagline}</div>
      </div>
    ),
    size,
  )
}
