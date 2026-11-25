import type { Metadata, Viewport } from "next"
import { Caveat, DM_Sans, Fredoka } from "next/font/google"
import { site } from "@/content/site"
import { SmoothScroll } from "@/components/motion/SmoothScroll"
import "./globals.css"

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
})

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-caveat",
  display: "swap",
})

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-dm-sans",
  display: "swap",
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
    <html lang="en" className={`${fredoka.variable} ${caveat.variable} ${dmSans.variable}`}>
      <body className="bg-cream text-espresso">
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  )
}
