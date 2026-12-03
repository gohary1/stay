import { Fragment } from "react"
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
 * Sour Gummy Bold's "o": ink 0.53em wide, 0.5em tall, sitting on the baseline; the span's top is the font's
 * ascent (0.996em above the baseline). The pastry is 0.5em + 2px, centred where the letter's ink is
 * (the extra 2px is split as 1px on each side, so it grows evenly around the same centre), then lifted 2px.
 */
const DONUT_STYLE = {
  position: "absolute",
  left: "calc(0.047em - 1px)",
  top: "calc(0.496em - 3px)", // 2px higher than centred, so it sits level with the other letters
  width: "calc(0.5em + 2px)",
  height: "calc(0.5em + 2px)",
  maxWidth: "none",
  pointerEvents: "none",
} as const

/**
 * The title, built letter by letter as it scrolls in (driven by HouseDrawing.tsx: each letter is a
 * [data-house-l] span, words never break inside). The first "o" of `donut.word` is shown as a spinning
 * pastry; the real "o" stays in place (just made invisible), so the pastry takes exactly the letter's place
 * (see .donut-o in globals.css). Screen readers and search get the plain title from the sr-only copy.
 */
function LetterTitle() {
  const { title, donut } = signatures
  const at = title.indexOf(donut.word)
  const o = at < 0 ? -1 : at + donut.word.indexOf("o")
  const words = title.split(" ")
  // where each word starts in the title (so the donut's letter can be found by position)
  const starts = words.map((_, wi) => words.slice(0, wi).join(" ").length + (wi ? 1 : 0))
  return (
    <>
      <span id="signatures-title" className="sr-only">
        {title}
      </span>
      <span aria-hidden="true">
        {words.map((w, wi) => {
          const from = starts[wi]
          return (
            <Fragment key={wi}>
              <span className="whitespace-nowrap">
                {Array.from(w).map((c, ci) =>
                  from + ci === o ? (
                    // sized in em right here (not only in CSS), so it's always letter-sized, never photo-sized
                    <span key={ci} className="house-l donut-o" data-house-l="" style={{ position: "relative", color: "transparent" }}>
                      o
                      {/* eslint-disable-next-line @next/next/no-img-element -- tiny decorative 15KB webp, no optimisation needed */}
                      <img src={donut.src} alt="" width={192} height={192} loading="lazy" decoding="async" style={DONUT_STYLE} />
                    </span>
                  ) : (
                    <span key={ci} className="house-l" data-house-l="">
                      {c}
                    </span>
                  ),
                )}
              </span>
              {wi < words.length - 1 && " "}
            </Fragment>
          )
        })}
      </span>
    </>
  )
}

export function Signatures() {
  return (
    <section aria-labelledby="signatures-title" className="house-next pb-20 sm:pb-28" data-anim="signatures" data-house="next">
      {/* top padding (.house-next) leaves room for the part of the drawn house that hangs into this section;
          z-[2]: above the drawing (z-1) */}
      <Container className="relative z-[2]">
        <Reveal className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <Label className="text-roast">{signatures.label}</Label>
            <Heading className="mt-4 text-roast">
              <span data-house="heading">
                <LetterTitle />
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
