import { menuPage } from "@/content/menu-page"
import { Container } from "@/components/ui/Container"
import { Hand } from "@/components/ui/Typography"
import { CupIcon } from "@/components/icons/Icons"
import { Reveal } from "@/components/motion/Reveal"

export function MenuClosing() {
  return (
    <section className="pb-24 pt-12 text-center sm:pb-32" data-anim="menu-closing">
      <Container>
        <Reveal>
          <CupIcon className="mx-auto size-12 text-roast" />
          <Hand className="mx-auto mt-4 max-w-[26ch] text-[30px] text-roast sm:text-[38px]">{menuPage.closing}</Hand>
        </Reveal>
      </Container>
    </section>
  )
}
