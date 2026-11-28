import { cafeJsonLd } from "@/lib/jsonld"
import { Nav } from "@/components/layout/Nav"
import { Footer } from "@/components/layout/Footer"
import { Hero } from "@/components/home/Hero"
import { WhyStay } from "@/components/home/WhyStay"
import { Signatures } from "@/components/home/Signatures"
import { MenuPreview } from "@/components/home/MenuPreview"
import { MakeItYours } from "@/components/home/MakeItYours"
import { OurCorner } from "@/components/home/OurCorner"
import { Visit } from "@/components/home/Visit"

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(cafeJsonLd()).replace(/</g, "\\u003c") }}
      />
      <Nav hideInHero />
      <main>
        <Hero />
        <WhyStay />
        <Signatures />
        <MenuPreview />
        <MakeItYours />
        <OurCorner />
        <Visit />
      </main>
      <Footer />
    </>
  )
}
