import type { Metadata } from "next"
import { menu } from "@/content/menu"
import { menuPage } from "@/content/menu-page"
import { Footer } from "@/components/layout/Footer"
import { MenuHeader } from "@/components/menu/MenuHeader"
import { CategoryNav } from "@/components/menu/CategoryNav"
import { MenuSection } from "@/components/menu/MenuSection"
import { MenuClosing } from "@/components/menu/MenuClosing"

export const metadata: Metadata = {
  title: menuPage.meta.title,
  description: menuPage.meta.description,
  alternates: { canonical: "/menu" },
  openGraph: { url: "/menu", description: menuPage.meta.description },
}

export default function MenuPage() {
  return (
    <>
      <MenuHeader />
      <main>
        <div className="h-6 sm:h-10" />
        <CategoryNav />
        {menu.map((category, i) => (
          <MenuSection key={category.id} category={category} index={i} />
        ))}
        <MenuClosing />
      </main>
      <Footer size="short" />
    </>
  )
}
