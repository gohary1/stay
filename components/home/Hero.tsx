import { preload } from "react-dom"
import { hero } from "@/content/home"
import { Button } from "@/components/ui/Button"
import { Label } from "@/components/ui/Typography"
import { HeroCup } from "./HeroCup"
import { HeroFloaters } from "./HeroFloaters"
import { heroTuningCss, heroTuningDefaults } from "./hero-tuning"

/**
 * Centered "cup through the words" hero.
 * The h1 and the cup share one grid cell (.hero-stage), so the cup sits in front of the words
 * and the stage is always as tall as whichever is bigger. Layout + entrance animation live in
 * the "hero" block of app/globals.css. The headline is plain server-rendered text, so it paints first;
 * the 3D cup loads afterwards inside a box that already has its final size.
 */
export function Hero() {
  // start downloading the cup model with the page, not after the 3D code arrives (it's the biggest file on
  // the page: on a slow phone that alone made the cup ~12 s later). Low priority, so it never holds up the
  // page's own files. crossOrigin "anonymous" matches how three.js fetches it, so the browser reuses this download.
  preload(hero.model.src, { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" })

  // "stay a little longer." → "stay a" / "little" / "longer." (the first two share a line from 768px up)
  const words = hero.title.split(" ")
  const lines = [words.slice(0, 2).join(" "), words.slice(2, -1).join(" "), words.at(-1)]

  return (
    <section aria-labelledby="hero-title" data-anim="hero" className="hero relative isolate flex items-center overflow-hidden">
      {/* layout numbers per screen size from hero-tuning.ts (cup size/offset, headline size/spacing, floaters) */}
      <style dangerouslySetInnerHTML={{ __html: heroTuningCss(heroTuningDefaults) }} />
      <HeroFloaters />

      <div className="relative mx-auto flex w-full flex-col items-center px-5 pb-14 pt-24 text-center sm:px-8 md:pb-16 md:pt-6">
        <Label className="hero-fade text-roast/70">{hero.label}</Label>

        <div className="hero-stage">
          <h1 id="hero-title" className="hero-title">
            <span className="hero-line hero-line--a">
              <span>{lines[0]}</span>
            </span>{" "}
            <span className="hero-line hero-line--b">
              <span>{lines[1]}</span>
            </span>{" "}
            <span className="hero-line hero-line--c">
              <span>{lines[2]}</span>
            </span>
          </h1>

          <HeroCup />
        </div>

        <p className="hero-fade hero-fade--late mt-6 max-w-[38ch] text-body-lg text-espresso">{hero.body}</p>
        <div className="hero-fade hero-fade--late mt-8 flex flex-wrap justify-center gap-3">
          <Button href={hero.primary.href}>{hero.primary.label}</Button>
          <Button href={hero.secondary.href} variant="secondary">
            {hero.secondary.label}
          </Button>
        </div>
      </div>
    </section>
  )
}
