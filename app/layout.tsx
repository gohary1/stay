import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { site } from "@/content/site"
import { SmoothScroll } from "@/components/motion/SmoothScroll"
import { Preloader, PreloaderHeadScript, PreloaderSite } from "@/components/layout/Preloader"
import { DevTune } from "@/components/dev/DevTune"
import { AnnouncementBar } from "@/components/layout/AnnouncementBar"
import { AnnouncementBarHead } from "@/components/layout/AnnouncementBarHead"
import "./globals.css"

// All fonts are self-hosted from app/fonts (licences alongside). Nothing is fetched from Google.

/** Sour Gummy — headings / display only (variable: wght 100–900, wdth 100–125) */
const sourGummy = localFont({
  src: "./fonts/SourGummy-Variable.woff2",
  variable: "--font-sour-gummy",
  weight: "100 900",
  display: "swap",
  fallback: ["ui-rounded", "system-ui", "sans-serif"],
})

/** DM Sans — body text and UI (variable: wght 100–1000, opsz 9–40) */
const dmSans = localFont({
  src: "./fonts/DMSans-Variable.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the preloader's head script adds classes to <html> before React loads
    <html lang="en" className={`${sourGummy.variable} ${dmSans.variable} ${caveat.variable}`} suppressHydrationWarning>
      <head>
        <PreloaderHeadScript />
        <AnnouncementBarHead />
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
      </body>
    </html>
  )
}
