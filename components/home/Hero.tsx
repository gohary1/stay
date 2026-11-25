import { hero } from "@/content/home"
import { Container } from "@/components/ui/Container"
import { Button } from "@/components/ui/Button"
import { Heading, Label } from "@/components/ui/Typography"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { Reveal } from "@/components/motion/Reveal"

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="pb-20 pt-6 sm:pb-28 sm:pt-10" data-anim="hero">
      <Container className="grid items-center gap-12 md:grid-cols-[1.05fr_1fr] md:gap-10 lg:gap-16">
        <Reveal anim="hero-copy">
          <Label className="text-roast">{hero.label}</Label>
          <Heading as="h1" size="hero" className="mt-5 text-roast" >
            <span id="hero-title">{hero.title}</span>
          </Heading>
          <p className="mt-6 max-w-[34ch] text-body-lg text-espresso">{hero.body}</p>
          <div className="mt-9 flex flex-col gap-3 min-[420px]:flex-row">
            <Button href={hero.primary.href}>{hero.primary.label}</Button>
            <Button href={hero.secondary.href} variant="secondary">
              {hero.secondary.label}
            </Button>
          </div>
        </Reveal>

        <Reveal anim="hero-image" delay={0.15} className="relative mx-auto w-full max-w-[520px]">
          <ImagePlaceholder
            label={hero.image.placeholder}
            src={hero.image.src}
            alt={hero.image.alt}
            className="blob-hero aspect-[4/5] w-full"
          />
          <p
            className="absolute -bottom-4 left-2 max-w-[13ch] -rotate-6 rounded-[28px_36px_30px_40px] bg-roast px-5 py-3 font-hand text-[24px] font-bold leading-[1.05] text-cream sm:-left-6 sm:text-[26px]"
            data-anim="hero-sticker"
          >
            {hero.sticker}
          </p>
        </Reveal>
      </Container>
    </section>
  )
}
