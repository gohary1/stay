import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
type ElementType = "div" | "section" | "article" | "header" | "p" | "span" | "h1" | "h2" | "h3" | "li" | "ul"

/** Centered page width with comfortable side padding (20px on phones). */
export function Container({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode
  className?: string
  as?: ElementType
}) {
  return <Tag className={cn("mx-auto w-full max-w-[1200px] px-5 sm:px-8", className)}>{children}</Tag>
}

/** Oat container with an uneven, hand-cut corner shape. */
export function BlobCard({
  children,
  className,
  shape = "a",
  as: Tag = "div",
}: {
  children: ReactNode
  className?: string
  shape?: "a" | "b" | "c" | "d"
  as?: ElementType
}) {
  const shapes = { a: "blob-a", b: "blob-b", c: "blob-c", d: "blob-d" }
  return <Tag className={cn("bg-oat", shapes[shape], className)}>{children}</Tag>
}
