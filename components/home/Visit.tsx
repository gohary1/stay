import { visit } from "@/content/home"
import { site } from "@/content/site"
import { BlobCard, Container } from "@/components/ui/Container"
import { Button } from "@/components/ui/Button"
import { Hand, Heading, Label } from "@/components/ui/Typography"
import { HouseIcon } from "@/components/icons/Icons"
import { Reveal } from "@/components/motion/Reveal"
import { VisitMap } from "@/components/home/VisitMap"

export function Visit() {
  const rows = [
    { label: visit.whereLabel, value: site.contact.address },
    { label: visit.whenLabel, value: site.contact.hours },
    {
      label: visit.sayHiLabel,
      value: (
        <a href={site.instagram.url} target="_blank" rel="noopener noreferrer" className="-my-2.5 inline-block py-2.5 underline decoration-caramel decoration-2 underline-offset-4 hover:text-cherry">
          {site.instagram.handle}
        </a>
      ),
    },
  ]

  return (
    <section id="visit" aria-labelledby="visit-title" className="pb-20 sm:pb-28" data-anim="visit">
      <Container>
        <Reveal>
          <BlobCard shape="b" className="grid gap-10 px-6 py-10 sm:px-12 sm:py-14 md:grid-cols-[1fr_1fr] md:items-center">
            <div>
              <div className="flex items-center gap-3 text-roast">
                <HouseIcon className="size-9" />
                <Label>{visit.label}</Label>
              </div>
              <Heading className="mt-4 text-roast">
                <span id="visit-title">{visit.title}</span>
              </Heading>

              <dl className="mt-8 grid gap-4">
                {rows.map((row) => (
                  <div key={row.label} className="grid grid-cols-[88px_1fr] items-baseline gap-3">
                    <dt>
                      <Hand as="span" className="text-[24px] text-roast">
                        {row.label}
                      </Hand>
                    </dt>
                    <dd className="text-body-lg">{row.value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-9 flex flex-col gap-3 min-[460px]:flex-row min-[460px]:flex-wrap">
                <Button href={site.contact.mapsUrl} external>
                  {visit.directions.label}
                </Button>
                <Button href={site.instagram.url} external variant="secondary">
                  {visit.instagram.label}
                </Button>
              </div>
            </div>

            {/* the whole drawing is a link to the real location (same link as "get directions") */}
            <a
              href={site.contact.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={visit.map.label}
              className="group blob-a block aspect-square w-full overflow-hidden border-2 border-roast bg-oat md:aspect-[4/5]"
            >
              <VisitMap className="block size-full transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]" />
            </a>
          </BlobCard>
        </Reveal>
      </Container>
    </section>
  )
}
