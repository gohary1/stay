import Navbar from "@/components/Navbar"
import Hero from "@/components/Hero"
import ShatterTransition from "@/components/ShatterTransition"
import WorkGallery from "@/components/WorkGallery"
import Manifesto from "@/components/Manifesto"
import ClientsSection from "@/components/ClientsSection"
import AthletesRoster from "@/components/AthletesRoster"
import CTASection from "@/components/CTASection"
import Footer from "@/components/Footer"

export default function Home() {
  return (
    <main>
      <Navbar />
      <Hero />
      <ShatterTransition />
      <WorkGallery />
      <Manifesto />
      <ClientsSection />
      <AthletesRoster />
      <CTASection />
      <Footer />
    </main>
  )
}
