import { makeItYours } from "@/content/home"
import { getItem } from "@/content/menu"
import { Container } from "@/components/ui/Container"
import { Hand, Heading, Label } from "@/components/ui/Typography"
import { PricePill } from "@/components/ui/PricePill"
import { Reveal } from "@/components/motion/Reveal"

const cardShapes = ["blob-a", "blob-b", "blob-d", "blob-c"]

/** Roast card that sits inside the oat menu band (continues MenuPreview's background). */
export function MakeItYours() {
  return (
    <section
      aria-labelledby="make-it-yours-title"
      className="rounded-b-[56px] bg-oat pb-20 pt-8 sm:rounded-b-[96px] sm:pb-28"
      data-anim="make-it-yours"
    >
      <Container>
        <Reveal className="blob-d grid gap-10 bg-roast px-6 py-10 text-cream sm:px-12 sm:py-14 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <Label className="text-oat">{makeItYours.label}</Label>
            <Heading className="mt-4 text-cream">
              <span id="make-it-yours-title">{makeItYours.title}</span>
            </Heading>
            <p className="mt-5 max-w-[40ch] text-body-lg text-oat">{makeItYours.body}</p>
            <Hand className="mt-5 text-[24px] text-cream">{makeItYours.note}</Hand>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {makeItYours.foams.map((id, i) => {
              const item = getItem(id)
              return (
                <li key={id} className={`${cardShapes[i % 4]} bg-cream p-5 text-espresso`}>
                  <div className="flex items-start justify-between gap-3">
                    <Hand as="h3" className="text-[26px] text-espresso">
                      {item.name}
                    </Hand>
                    <PricePill price={item.price} />
                  </div>
                  <p className="mt-2 text-[14px] leading-[1.5] text-espresso/85">{item.description}</p>
                </li>
              )
            })}
          </ul>
        </Reveal>
      </Container>
    </section>
  )
}
