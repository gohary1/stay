import { ourCorner } from "@/content/home"
import { cn } from "@/lib/utils"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { Reveal } from "@/components/motion/Reveal"
import { V60Film } from "./V60Film"

/** Where the two arch photos sit: back on the cream page, or still on the roast stage. */
const PHOTOS_ON: "cream" | "roast" = "cream"

const archClass = {
  "arch-top": "rounded-t-full rounded-b-[40px]",
  "arch-bottom": "rounded-b-full rounded-t-[40px]",
}

/**
 * "our corner": the scroll-driven v60 chapter film on a roast band (V60Film.tsx),
 * then the photo row underneath.
 */
export function OurCorner() {
  return (
    <section id="corner" aria-labelledby="corner-title" className="corner" data-photos={PHOTOS_ON} data-anim="our-corner">
      <div className="corner-band">
        <V60Film />
        {PHOTOS_ON === "roast" && <CornerPhotos />}
      </div>

      {PHOTOS_ON === "cream" && <CornerPhotos />}
    </section>
  )
}

/** Arch photo · paragraph · arch photo (placeholders until the real photos arrive). */
function CornerPhotos() {
  const [left, right] = ourCorner.images
  return (
    <div className="corner-photos">
      {[left, right].map((img, i) => (
        <Reveal key={img.src} delay={i * 0.08} anim="corner-image" className={i === 0 ? "corner-photos__a" : "corner-photos__b"}>
          <ImagePlaceholder
            label={img.placeholder}
            src={img.src}
            alt={img.alt}
            className={cn("aspect-[3/4] w-full", archClass[img.shape])}
          />
        </Reveal>
      ))}
      <Reveal className="corner-photos__text" delay={0.04}>
        <p className="corner-photos__p">{ourCorner.side}</p>
      </Reveal>
    </div>
  )
}
