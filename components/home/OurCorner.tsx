import { V60Film } from "./V60Film"

/**
 * "our corner": the scroll-driven v60 chapter film on a roast band (V60Film.tsx).
 * (The photo row that used to sit under it is now "the space", TheSpace.tsx.)
 */
export function OurCorner() {
  return (
    <section id="corner" aria-labelledby="corner-title" className="corner" data-anim="our-corner">
      {/* data-tone="dark": the scroll progress line turns cream over this band (ScrollProgress.tsx) */}
      <div className="corner-band" data-tone="dark">
        <V60Film />
      </div>
    </section>
  )
}
