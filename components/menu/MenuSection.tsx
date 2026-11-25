import type { MenuCategory } from "@/content/menu"
import { cn } from "@/lib/utils"
import { BlobCard, Container } from "@/components/ui/Container"
import { Hand, Heading } from "@/components/ui/Typography"
import { MenuRow } from "@/components/ui/MenuRow"
import { Reveal } from "@/components/motion/Reveal"

const shapes = ["a", "b", "c", "d"] as const

/** One menu category: lowercase H2 + Caveat side note, then an oat blob of rows. */
export function MenuSection({ category, index }: { category: MenuCategory; index: number }) {
  const titleId = `${category.id}-title`
  return (
    <section id={category.id} aria-labelledby={titleId} className="py-10 sm:py-14" data-anim="menu-section">
      <Container>
        <Reveal>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <Heading className={cn(category.tone === "matcha" ? "text-matcha" : "text-roast")}>
              <span id={titleId}>{category.title}.</span>
            </Heading>
            <Hand className="text-[26px] text-roast/85 sm:text-[30px]">{category.note}</Hand>
          </div>

          <BlobCard shape={shapes[index % shapes.length]} className="mt-6 grid gap-x-14 px-5 py-5 sm:px-10 sm:py-8 md:grid-cols-2">
            {category.items.map((item) => (
              <MenuRow key={item.id} item={item} pillClassName="bg-cream" />
            ))}
          </BlobCard>
        </Reveal>
      </Container>
    </section>
  )
}
