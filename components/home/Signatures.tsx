import { signatures } from "@/content/home"
import { getItem } from "@/content/menu"
import { BlobCard, Container } from "@/components/ui/Container"
import { Hand, Heading, Label } from "@/components/ui/Typography"
import { SignatureBadge } from "@/components/ui/Badges"
import { PricePill } from "@/components/ui/PricePill"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { Reveal } from "@/components/motion/Reveal"

const shapes = ["a", "b", "c", "d"] as const

export function Signatures() {
  return (
    <section aria-labelledby="signatures-title" className="py-20 sm:py-28" data-anim="signatures">
      <Container>
        <Reveal className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <Label className="text-roast">{signatures.label}</Label>
            <Heading className="mt-4 text-roast">
              <span id="signatures-title">{signatures.title}</span>
            </Heading>
          </div>
          <p className="max-w-[32ch] text-body-lg md:justify-self-end">{signatures.side}</p>
        </Reveal>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {signatures.items.map((entry, i) => {
            const item = getItem(entry.id)
            return (
              <Reveal as="li" key={entry.id} delay={(i % 3) * 0.08} anim="signature-card">
                <BlobCard as="article" shape={shapes[i % shapes.length]} className="flex h-full flex-col p-4 pb-7">
                  <ImagePlaceholder
                    label={signatures.imagePlaceholder}
                    src={entry.image}
                    alt={item.name}
                    className={`${["blob-b", "blob-c", "blob-d", "blob-a"][i % 4]} aspect-[5/4] w-full bg-cream`}
                  />
                  <div className="mt-5 flex items-center justify-between gap-3 px-2">
                    <SignatureBadge />
                    <PricePill price={item.price} className="bg-cream" />
                  </div>
                  <Hand as="h3" className="mt-4 px-2 text-[32px] text-espresso">
                    {item.name}
                  </Hand>
                  <p className="mt-2 px-2 text-[16px] leading-[1.55]">{entry.description ?? item.description}</p>
                </BlobCard>
              </Reveal>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}
