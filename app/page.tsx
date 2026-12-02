import { cafeJsonLd } from "@/lib/jsonld"
import { Nav } from "@/components/layout/Nav"
import { Footer } from "@/components/layout/Footer"
import { ScrollProgress } from "@/components/layout/ScrollProgress"
import { Hero } from "@/components/home/Hero"
import { WhyStay } from "@/components/home/WhyStay"
import { Signatures } from "@/components/home/Signatures"
import { HouseDrawing } from "@/components/home/HouseDrawing"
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
        <Hero />
        {/* the hand-drawn stay. house on the seam between these two (components/home/HouseDrawing.tsx) */}
        <HouseDrawing>
          <WhyStay />
          <Signatures />
        </HouseDrawing>
        <TheSpace />
        <MenuPreview />
        <MakeItYours />
        <OurCorner />
        <Reviews />
        <Visit />
      </main>
      <Footer />
      {/* the progress line on the right edge (after the page, so the sections it measures are already there) */}
      <ScrollProgress />
    </>
  )
}
