import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { site } from "@/content/site"
import { SmoothScroll } from "@/components/motion/SmoothScroll"
import { Preloader, PreloaderHeadScript, PreloaderSite } from "@/components/layout/Preloader"
import { DevTune } from "@/components/dev/DevTune"
import { HoverTune } from "@/components/dev/HoverTune"
import { Magnetic } from "@/components/layout/Magnetic"
import { hoverRootCss } from "@/components/ui/hover-tuning"
import { AnnouncementBar } from "@/components/layout/AnnouncementBar"
import { AnnouncementBarHead } from "@/components/layout/AnnouncementBarHead"
import "./globals.css"

// All fonts are self-hosted from app/fonts (licences alongside). Nothing is fetched from Google.

/** Sour Gummy — headings / display only (variable, trimmed to what the site uses: wght 400–900, wdth 100–112;
 *  scripts/trim-fonts.py, full font in design/fonts-full) */
const sourGummy = localFont({
  src: "./fonts/SourGummy-Variable.woff2",
  variable: "--font-sour-gummy",
  weight: "400 900",
  display: "swap",
  fallback: ["ui-rounded", "system-ui", "sans-serif"],
})

/** DM Sans — body text and UI (variable, trimmed to what the site uses: wght 400–700, opsz 9–40;
 *  scripts/trim-fonts.py, full font in design/fonts-full) */
const dmSans = localFont({
  src: "./fonts/DMSans-Variable.woff2",
  variable: "--font-dm-sans",
  weight: "400 700",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
})

/** Caveat Bold — the handwritten accent (captions, stickers, menu names) */
const caveat = localFont({
  src: "./fonts/Caveat-Bold.woff2",
  variable: "--font-caveat",
  weight: "700",
  display: "swap",
  fallback: ["Comic Sans MS", "cursive"],
})

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.seo.title, template: site.seo.titleTemplate },
  description: site.seo.description,
  applicationName: site.legalName,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.legalName,
    title: site.seo.title,
    description: site.seo.description,
    locale: "en_EG",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: site.seo.title,
    description: site.seo.description,
  },
}

export const viewport: Viewport = {
  themeColor: "#FCFCE4",
}

// visitor stats + speed scores only in builds made on Vercel (VERCEL=1 there), where their scripts exist;
// locally they would only 404
const onVercel = !!process.env.VERCEL

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the preloader's head script adds classes to <html> before React loads
    <html lang="en" className={`${sourGummy.variable} ${dmSans.variable} ${caveat.variable}`} suppressHydrationWarning>
      <head>
        <PreloaderHeadScript />
        <AnnouncementBarHead />
        {/* the hover system's numbers (components/ui/hover-tuning.ts) */}
        <style dangerouslySetInnerHTML={{ __html: hoverRootCss() }} />
      </head>
      <body className="bg-cream text-espresso">
        <Preloader />
        <SmoothScroll>
          <PreloaderSite>
            {/* the same bar above the nav on every page; only its content changes (/menu: ticker) */}
            <AnnouncementBar />
            {children}
          </PreloaderSite>
        </SmoothScroll>
        {/* dev only: tuning panel on ?tune (renders nothing in production) */}
        <DevTune />
        <HoverTune />
        <Magnetic />
        {onVercel && <Analytics />}
        {onVercel && <SpeedInsights />}
      </body>
    </html>
  )
}
