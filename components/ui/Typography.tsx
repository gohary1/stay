import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
type ElementType = "div" | "section" | "article" | "header" | "p" | "span" | "h1" | "h2" | "h3" | "li" | "ul"

/** "FOR ANOTHER CUP" style label — DM Sans bold, uppercase, wide tracking. */
export function Label({ children, className, as: Tag = "p" }: { children: ReactNode; className?: string; as?: ElementType }) {
  return <Tag className={cn("font-sans text-label font-bold uppercase tracking-[0.24em]", className)}>{children}</Tag>
}

/** Sour Gummy headline — ExtraBold (800) for the hero, Bold (700) for section titles. Copy should always be lowercase and end with a full stop. */
export function Heading({
  children,
  className,
  as: Tag = "h2",
  size = "h2",
}: {
  children: ReactNode
  className?: string
  as?: ElementType
  size?: "hero" | "h2"
}) {
  return (
    <Tag
      className={cn(
        "font-display lowercase",
        size === "hero" ? "text-hero font-extrabold tracking-[-0.01em]" : "text-h2 font-bold tracking-normal",
        className,
      )}
    >
      {children}
    </Tag>
  )
}

/** Caveat Bold — the menu's handwriting. */
export function Hand({ children, className, as: Tag = "p" }: { children: ReactNode; className?: string; as?: ElementType }) {
  return <Tag className={cn("font-hand font-bold leading-tight", className)}>{children}</Tag>
}
