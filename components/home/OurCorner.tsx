import { ourCorner } from "@/content/home"
import { cn } from "@/lib/utils"
import { Container } from "@/components/ui/Container"
import { Heading, Label } from "@/components/ui/Typography"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { Reveal } from "@/components/motion/Reveal"
import { CornerPour } from "./CornerPour"

const shapeClass = {
  "arch-top": "rounded-t-full rounded-b-[40px]",
  blob: "blob-c",
  "arch-bottom": "rounded-b-full rounded-t-[40px]",
}

export function OurCorner() {
  return (
    <section id="corner" aria-labelledby="corner-title" className="py-20 sm:py-28" data-anim="our-corner">
      <Container>
        <Reveal className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
          <div>
            <Label className="text-roast">{ourCorner.label}</Label>
            <Heading className="mt-4 text-roast">
              <span id="corner-title">{ourCorner.title}</span>
            </Heading>
          </div>
          <p className="max-w-[32ch] text-body-lg md:justify-self-end">{ourCorner.side}</p>
        </Reveal>

        <ul className="mt-12 grid gap-5 sm:grid-cols-3 sm:items-center">
          {ourCorner.images.map((img, i) => (
            <Reveal as="li" key={img.src} delay={i * 0.08} anim="corner-image">
              {img.pour ? (
                <CornerPour className={cn("w-full", shapeClass[img.shape], "aspect-[4/5] sm:aspect-[3/4]")} />
              ) : (
                <ImagePlaceholder
                  label={img.placeholder}
                  src={img.src}
                  alt={img.alt}
                  className={cn(
                    "w-full",
                    shapeClass[img.shape],
                    img.shape === "blob" ? "aspect-[4/5] sm:aspect-[3/4]" : "aspect-[4/5] sm:aspect-[3/5]",
                  )}
                />
              )}
            </Reveal>
          ))}
        </ul>
      </Container>
    </section>
  )
}
