import { menuPage } from "@/content/menu-page"
import { Nav } from "@/components/layout/Nav"
import { Container } from "@/components/ui/Container"
import { Heading, Label } from "@/components/ui/Typography"
import { Reveal } from "@/components/motion/Reveal"

/** Cherry top band: navigation + centered intro. */
export function MenuHeader() {
  return (
    <div className="rounded-b-[56px] bg-cherry text-cream sm:rounded-b-[96px]" data-anim="menu-header">
      <Nav tone="dark" />
      <Container className="pb-20 pt-10 text-center sm:pb-28 sm:pt-16">
        <Reveal>
          <Label className="text-oat">{menuPage.label}</Label>
          <Heading as="h1" size="hero" className="mt-5 text-cream">
            {menuPage.title}
          </Heading>
          <p className="mx-auto mt-6 max-w-[38ch] text-body-lg text-oat">{menuPage.body}</p>
        </Reveal>
      </Container>
    </div>
  )
}
