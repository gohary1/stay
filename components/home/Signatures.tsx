import { signatures } from "@/content/home"
import { getItem } from "@/content/menu"
import { BlobCard, Container } from "@/components/ui/Container"
import { Hand, Heading, Label } from "@/components/ui/Typography"
import { SignatureBadge } from "@/components/ui/Badges"
import { PricePill } from "@/components/ui/PricePill"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { Reveal } from "@/components/motion/Reveal"

const shapes = ["a", "b", "c", "d"] as const

/**
 * The title with the first "o" of `donut.word` shown as a spinning pastry.
 * The real "o" stays in the text (just made invisible), so the heading still reads "…come back for."
 * for screen readers and search, and the pastry takes exactly the letter's place (see .donut-o in globals.css).
 */
/**
 * Sour Gummy Bold's "o": ink 0.53em wide, 0.5em tall, sitting on the baseline; the span's top is the font's
 * ascent (0.996em above the baseline). The pastry is 0.5em + 2px, centred where the letter's ink is
 * (the extra 2px is split as 1px on each side, so it grows evenly around the same centre).
 */
const DONUT_STYLE = {
  position: "absolute",
  left: "calc(0.047em - 1px)",
  top: "calc(0.496em - 1px)",
  width: "calc(0.5em + 2px)",
  height: "calc(0.5em + 2px)",
  maxWidth: "none",
  pointerEvents: "none",
} as const

function DonutTitle() {
  const { title, donut } = signatures
  const at = title.indexOf(donut.word)
  if (at < 0) return title
  const o = at + donut.word.indexOf("o")
  return (
    <>
      {title.slice(0, o)}
      {/* sized in em right here (not only in CSS), so it's always letter-sized, never photo-sized */}
      <span className="donut-o" style={{ position: "relative", color: "transparent" }}>
        o
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative 15KB webp, no optimisation needed */}
        <img
          src={donut.src}
          alt=""
          aria-hidden="true"
          width={192}
          height={192}
          decoding="async"
          style={DONUT_STYLE}
        />
      </span>
      {title.slice(o + 1)}
    </>
  )
}

export function Signatures() {
  return (
    <section aria-labelledby="signatures-title" className="py-20 sm:py-28" data-anim="signatures">
      <Container>
        <Reveal className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <Label className="text-roast">{signatures.label}</Label>
            <Heading className="mt-4 text-roast">
              <span id="signatures-title">
                <DonutTitle />
              </span>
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
