import { whyStay } from "@/content/home"
import { Container } from "@/components/ui/Container"
import { Hand, Label } from "@/components/ui/Typography"
import { CupIcon } from "@/components/icons/Icons"
import { Reveal } from "@/components/motion/Reveal"

export function WhyStay() {
  return (
    <section id="story" aria-label={whyStay.label} className="bg-roast py-24 text-cream sm:py-32" data-anim="why-stay">
      <Container className="max-w-[1000px] text-center">
        <Reveal>
          <CupIcon className="mx-auto size-12 text-oat" />
          <Label className="mt-5 text-oat">{whyStay.label}</Label>
          <p className="mt-6 font-display text-statement font-medium text-cream">{whyStay.statement}</p>
          <Hand className="mt-6 text-[28px] text-oat sm:text-[32px]">{whyStay.signoff}</Hand>
        </Reveal>
      </Container>
    </section>
  )
}
