"use client"

import { useId, useRef, useState, type KeyboardEvent } from "react"
import { menuPreview } from "@/content/home"
import { getCategory } from "@/content/menu"
import { cn } from "@/lib/utils"
import { Container } from "@/components/ui/Container"
import { Button } from "@/components/ui/Button"
import { Hand, Heading, Label } from "@/components/ui/Typography"
import { MenuRow } from "@/components/ui/MenuRow"
import { Reveal } from "@/components/motion/Reveal"

export function MenuPreview() {
  const [active, setActive] = useState(menuPreview.defaultTab)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const baseId = useId()
  const tabs = menuPreview.tabs
  const activeTab = tabs.find((t) => t.id === active) ?? tabs[0]

  // arrow-key navigation between tabs (WAI-ARIA tabs pattern)
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index
    if (e.key === "ArrowRight") next = (index + 1) % tabs.length
    else if (e.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = tabs.length - 1
    else return
    e.preventDefault()
    setActive(tabs[next].id)
    tabRefs.current[next]?.focus()
  }

  return (
    <section
      aria-labelledby="menu-preview-title"
      className="rounded-t-[56px] bg-oat pb-12 pt-20 sm:rounded-t-[96px] sm:pt-28"
      data-anim="menu-preview"
    >
      <Container>
        <Reveal className="max-w-[720px]">
          <Label className="text-roast">{menuPreview.label}</Label>
          <Heading className="mt-4 text-roast">
            <span id="menu-preview-title">{menuPreview.title}</span>
          </Heading>
          <p className="mt-5 max-w-[44ch] text-body-lg">{menuPreview.body}</p>
        </Reveal>

        <Reveal className="mt-10">
          <div role="tablist" aria-label={menuPreview.tablistLabel} className="flex flex-wrap gap-2">
            {tabs.map((tab, i) => {
              const selected = tab.id === activeTab.id
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(tab.id)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                  className={cn(
                    "min-h-11 rounded-full border-[1.5px] border-roast px-5 text-[16px] font-medium transition-colors",
                    selected ? "bg-roast text-cream" : "text-roast hover:bg-cream",
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div
            id={`${baseId}-panel`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${activeTab.id}`}
            className="blob-c mt-6 space-y-8 bg-cream px-5 py-6 sm:px-10 sm:py-10"
            data-anim="menu-preview-panel"
          >
            {activeTab.categories.map((categoryId) => {
              const category = getCategory(categoryId)
              return (
                <div key={category.id}>
                  <Hand className="mb-2 text-[22px] text-roast/80">{category.note}</Hand>
                  <div className="grid gap-x-12 md:grid-cols-2">
                    {category.items.map((item) => (
                      <MenuRow key={item.id} item={item} />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-8">
            <Button href={menuPreview.cta.href}>{menuPreview.cta.label}</Button>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
