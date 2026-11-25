"use client"

import { useEffect, useRef, useState } from "react"
import { menu } from "@/content/menu"
import { menuPage } from "@/content/menu-page"
import { cn } from "@/lib/utils"

/**
 * Sticky row of category pills. Plain anchor links (#matcha …) — Lenis glides to them.
 * The pill for the section currently on screen is filled.
 */
export function CategoryNav() {
  const [current, setCurrent] = useState<string>(menu[0].id)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const sections = menu
      .map((c) => document.getElementById(c.id))
      .filter((el): el is HTMLElement => !!el)

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length) setCurrent(visible[0].target.id)
      },
      { rootMargin: "-30% 0px -60% 0px" },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [])

  // keep the active pill in view on small screens
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-id="${current}"]`)
    const list = listRef.current
    if (!el || !list) return
    list.scrollTo({ left: el.offsetLeft - list.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" })
  }, [current])

  return (
    <nav
      aria-label={menuPage.categoryNavLabel}
      className="sticky top-0 z-20 bg-cream/95 py-3 backdrop-blur-sm"
      data-anim="category-nav"
    >
      <ul
        ref={listRef}
        data-lenis-prevent
        className="mx-auto flex max-w-[1200px] gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:flex-wrap sm:justify-center sm:px-8 [&::-webkit-scrollbar]:hidden"
      >
        {menu.map((category) => {
          const active = category.id === current
          return (
            <li key={category.id} data-id={category.id} className="shrink-0">
              <a
                href={`#${category.id}`}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center whitespace-nowrap rounded-full border-[1.5px] border-roast px-4 text-[15px] font-medium transition-colors",
                  active ? "bg-roast text-cream" : "text-roast hover:bg-oat",
                )}
              >
                {menuPage.shortLabels[category.id] ?? category.title}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
