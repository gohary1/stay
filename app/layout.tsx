import type { Metadata } from "next"
import { Barlow_Condensed, Inter } from "next/font/google"
import "./globals.css"

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["900"],
  style: ["normal"],
  variable: "--font-display-var",
  display: "swap",
})

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body-var",
  display: "swap",
})

export const metadata: Metadata = {
  title: "PODIUM — Creative Direction & Production for Athleticism",
  description:
    "We help sports brands tell stories through fieldwork, narrative, and creative research, with deep production expertise.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${barlowCondensed.variable} ${inter.variable}`}
    >
      <body>{children}</body>
    </html>
  )
}
