import { site } from "@/content/site"

/** schema.org CafeOrCoffeeShop — rendered as JSON-LD on the homepage. */
export function cafeJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: site.legalName,
    alternateName: site.name,
    slogan: site.tagline.toLowerCase(),
    description: site.seo.description,
    url: site.url,
    image: `${site.url}/opengraph-image`,
    logo: `${site.url}/images/brand/logo-mark.png`,
    servesCuisine: ["Coffee", "Tea", "Matcha"],
    priceRange: "90–270 EGP",
    currenciesAccepted: "EGP",
    hasMenu: `${site.url}/menu`,
    sameAs: [site.instagram.url],
    telephone: site.contact.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.contact.address,
      addressLocality: site.contact.city,
      addressCountry: site.contact.country,
    },
    openingHours: site.contact.hours, // e.g. "Mo-Su 08:00-01:00"
  }
}
