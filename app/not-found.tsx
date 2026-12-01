import type { Metadata } from "next"
import { site } from "@/content/site"
import { Nav } from "@/components/layout/Nav"
import { Container } from "@/components/ui/Container"
import { Button } from "@/components/ui/Button"
import { Heading, Label } from "@/components/ui/Typography"
import { CupIcon } from "@/components/icons/Icons"

const t = site.notFound

export const metadata: Metadata = {
  title: t.metaTitle,
}

/**
 * Any address that doesn't exist lands here (with a real 404 status).
 * Next adds <meta name="robots" content="noindex"> to this page; the preloader's head script
 * sees it and skips the preloader (components/layout/preloader-engine.ts).
 * Keep it light, no <Footer>: Next embeds this page in every page's data (so it can show
 * "not found" instantly), and the footer's hand-drawn SVGs added ~57 KB to every page.
 */
export default function NotFound() {
  return (
    <>
      <Nav />
      <main>
        <section className="flex min-h-[80svh] items-center py-24 text-center sm:py-32">
          <Container>
            <CupIcon className="pointer-events-none mx-auto size-14 text-roast" />
            <Label className="mt-6 text-roast/70">{t.label}</Label>
            <Heading as="h1" size="hero" className="mx-auto mt-3 max-w-[14ch] text-roast">
              {t.title}
            </Heading>
            <p className="mx-auto mt-5 max-w-[36ch] font-sans text-[18px] leading-relaxed text-espresso/80">{t.line}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Button href="/">{t.home}</Button>
              <Button href="/menu" variant="secondary">
                {t.menu}
              </Button>
            </div>
          </Container>
        </section>
      </main>
    </>
  )
}
