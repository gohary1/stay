import Link from "next/link"
import { site } from "@/content/site"
import { Container } from "@/components/ui/Container"
import { HouseMark, Wordmark } from "@/components/ui/BrandMarks"
import { InstagramIcon, MapsIcon, TikTokIcon, WhatsAppIcon } from "@/components/icons/SocialIcons"
import { FooterEntrance } from "@/components/layout/FooterEntrance"
import { SubscribeForm } from "@/components/layout/SubscribeForm"

const { footer } = site

const isExternal = (href: string) => href.startsWith("http")

/** A link that opens in a new tab when it leaves the site. */
function FooterLink({ href, className, label, children }: { href: string; className: string; label?: string; children: React.ReactNode }) {
  if (isExternal(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} aria-label={label}>
        {children}
      </a>
    )
  }
  return (
    <Link href={href} className={className} aria-label={label}>
      {children}
    </Link>
  )
}

function FooterLinks() {
  const contactHref = footer.social.whatsapp.url || footer.contact.fallbackHref
  const links = [...footer.links, { label: footer.contact.label, href: contactHref }]
  return (
    <nav aria-label={footer.linksLabel}>
      {/* centred as a block on phones, the links themselves line up on the left */}
      <ul className="mx-auto flex w-fit flex-col items-start gap-1.5 text-left md:mx-0">
        {links.map((link) => (
          <li key={link.label}>
            <FooterLink
              href={link.href}
              className="inline-block py-1 font-sans text-[13px] uppercase leading-[18px] tracking-[0.14em] text-cream/80 transition-colors hover:text-cream"
            >
              {link.label}
            </FooterLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

const socialIcons = [
  { key: "instagram", Icon: InstagramIcon },
  { key: "tiktok", Icon: TikTokIcon },
  { key: "whatsapp", Icon: WhatsAppIcon },
  { key: "maps", Icon: MapsIcon },
] as const

function SocialRow() {
  // only the ones with a url set in content/site.ts
  const items = socialIcons.filter(({ key }) => footer.social[key].url)
  if (items.length === 0) return null
  return (
    <ul aria-label={footer.socialLabel} className="flex items-center justify-center md:-ml-2.5 md:justify-start">
      {items.map(({ key, Icon }) => (
        <li key={key}>
          {/* 20px icon in a 40px tap area: 10px around each icon, so 20px between icons */}
          <FooterLink
            href={footer.social[key].url}
            label={footer.social[key].label}
            className="inline-flex size-10 items-center justify-center rounded-full text-cream/80 transition-colors hover:text-cream"
          >
            <Icon className="size-5" />
          </FooterLink>
        </li>
      ))}
    </ul>
  )
}

/**
 * Roast footer, used on every page.
 * Phones: one centred column. 768px and up: brand | links | sign-up, then the credit row.
 */
export function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="bg-roast text-cream [&_:focus-visible]:outline-cream" data-anim="footer" data-tone="dark">
      <Container className="pb-6 pt-16">
        <div className="flex flex-col items-center gap-12 text-center md:grid md:grid-cols-3 md:items-start md:gap-8 md:text-left">
          {/* 1. brand */}
          <div className="flex flex-col items-center md:items-start">
            <FooterEntrance className="flex flex-col items-center md:items-start">
              <HouseMark className="h-auto w-16" />
              <Wordmark title={site.name} className="mt-3 h-auto w-[120px]" />
            </FooterEntrance>
            <p className="mt-3 font-sans text-[10px] uppercase leading-none tracking-[0.3em] text-caramel">
              {footer.kicker}
            </p>
          </div>

          {/* 2. links */}
          <div className="md:justify-self-center">
            <FooterLinks />
          </div>

          {/* 3. sign-up + socials */}
          <div className="flex w-full max-w-[320px] flex-col items-center gap-6 md:items-stretch md:justify-self-end">
            <SubscribeForm />
            <SocialRow />
          </div>
        </div>

        {/* divider + credit */}
        <div className="mt-12 flex flex-col items-center gap-2 border-t border-cream/15 pt-6 text-center md:flex-row md:justify-between md:text-left">
          <p className="font-sans text-[11px] text-cream/60">
            {footer.copyright.replace("{year}", String(year))} · {footer.credit.before}{" "}
            <FooterLink href={footer.credit.url} className="underline decoration-cream/30 underline-offset-2 transition-colors hover:text-cream">
              {footer.credit.name}
            </FooterLink>
          </p>
          <p className="hidden font-sans text-[12px] text-cream/80 md:block">{footer.signoff}</p>
        </div>
      </Container>
    </footer>
  )
}
