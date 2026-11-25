import Link from "next/link"
import { cn } from "@/lib/utils"
import { site } from "@/content/site"
import { Logo } from "@/components/ui/Logo"
import { Label } from "@/components/ui/Typography"
import { Container } from "@/components/ui/Container"

function FooterLinks() {
  return (
    <ul className="flex flex-wrap items-center gap-x-1 gap-y-1">
      {site.footer.links.map((link) => {
        const external = link.href.startsWith("http")
        const cls = "inline-flex min-h-11 items-center rounded-full px-3 text-oat transition-colors hover:bg-cream/10 hover:text-cream"
        return (
          <li key={link.href}>
            {external ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={cls}>
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className={cls}>
                {link.label}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/**
 * Espresso footer.
 * size="full"  → homepage: huge centered logo + tagline
 * size="short" → menu page: just the bottom row
 */
export function Footer({ size = "full" }: { size?: "full" | "short" }) {
  return (
    <footer className="bg-espresso text-cream" data-anim="footer">
      <Container>
        {size === "full" && (
          <div className="flex flex-col items-center pb-14 pt-20 text-center sm:pt-28">
            <Logo className="h-auto w-[min(82vw,600px)] text-cream" />
            <Label className="mt-6 text-oat">{site.tagline}</Label>
          </div>
        )}
        <div
          className={cn(
            "flex flex-col items-start justify-between gap-3 py-6 text-[15px] sm:flex-row sm:items-center",
            size === "full" ? "border-t border-cream/15" : "py-8",
          )}
        >
          <div className="flex items-center gap-4">
            {size === "short" && <Logo className="h-8 text-cream" />}
            <p className="text-oat">{site.footer.copyright}</p>
          </div>
          <nav aria-label="Footer">
            <FooterLinks />
          </nav>
        </div>
      </Container>
    </footer>
  )
}
