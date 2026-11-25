import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
type ElementType = "div" | "section" | "article" | "header" | "p" | "span" | "h1" | "h2" | "h3" | "li" | "ul"

/** "FOR ANOTHER CUP" style label — DM Sans bold, uppercase, wide tracking. */
export function Label({ children, className, as: Tag = "p" }: { children: ReactNode; className?: string; as?: ElementType }) {
  return <Tag className={cn("font-body text-label font-bold uppercase tracking-[0.24em]", className)}>{children}</Tag>
}

/** Fredoka SemiBold headline. Copy should always be lowercase and end with a full stop. */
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
        "font-display font-semibold lowercase tracking-[-0.01em]",
        size === "hero" ? "text-hero" : "text-h2",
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
