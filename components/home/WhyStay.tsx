import { Fragment } from "react"
import { whyStay } from "@/content/home"
import { Container } from "@/components/ui/Container"
import { Hand, Label } from "@/components/ui/Typography"
import { CupIcon } from "@/components/icons/Icons"
import { Reveal } from "@/components/motion/Reveal"

/**
 * The dark "why stay" band. The hand-drawn house (HouseDrawing.tsx) sits on its bottom edge, in cream
 * ink where it overlaps, with the giant seam word at its top. The statement fills in word by word as it scrolls up
 * (each word is a plain inline span, so it reads as one normal sentence).
 */
export function WhyStay() {
  const words = whyStay.statement.split(" ")
  return (
    <section id="story" aria-label={whyStay.label} className="bg-roast py-24 text-cream sm:py-32" data-anim="why-stay" data-house="band" data-tone="dark">
      {/* z-[2]: above the drawing (z-1) */}
      <Container className="relative z-[2] max-w-[1000px] text-center">
        <Reveal>
          <CupIcon className="mx-auto size-12 text-oat" />
          <Label className="mt-5 text-oat">{whyStay.label}</Label>
          <p className="mt-6 font-display text-statement font-medium text-cream" data-house="story">
            {words.map((w, i) => (
              <Fragment key={i}>
                <span className="house-w" data-house-w="">
                  {w}
                </span>
                {i < words.length - 1 && " "}
              </Fragment>
            ))}
          </p>
          <Hand className="mt-6 text-[28px] text-oat sm:text-[32px]">{whyStay.signoff}</Hand>
        </Reveal>
      </Container>
    </section>
  )
}
