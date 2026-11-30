import { cafeJsonLd } from "@/lib/jsonld"
import { Nav } from "@/components/layout/Nav"
import { Footer } from "@/components/layout/Footer"
import { Hero } from "@/components/home/Hero"
import { WhyStay } from "@/components/home/WhyStay"
import { Signatures } from "@/components/home/Signatures"
import { FullStopLine } from "@/components/home/FullStopLine"
import { TheSpace } from "@/components/home/TheSpace"
import { MenuPreview } from "@/components/home/MenuPreview"
import { MakeItYours } from "@/components/home/MakeItYours"
import { OurCorner } from "@/components/home/OurCorner"
import { Reviews } from "@/components/home/Reviews"
import { Visit } from "@/components/home/Visit"

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(cafeJsonLd()).replace(/</g, "\\u003c") }}
      />
      <Nav autoHide />
      <main>
        {/* the hero's period draws a line down to the stay. house (components/home/FullStopLine.tsx) */}
        <FullStopLine>
          <Hero />
          <WhyStay />
          <Signatures />
        </FullStopLine>
        <TheSpace />
        <MenuPreview />
        <MakeItYours />
        <OurCorner />
        <Reviews />
        <Visit />
      </main>
      <Footer />
    </>
  )
}
