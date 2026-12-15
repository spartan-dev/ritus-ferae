import type { Show } from "./shows.ts";

export function musicEvent(show: Show, site: string) {
  const d = show.details;
  const free = show.admission === "free";
  return {
    "@context": "https://schema.org",
    eventStatus: "https://schema.org/EventScheduled",
    description: d.description,
    organizer: d.organizer ? { "@type": "Organization", name: d.organizer, url: d.website } : undefined,
    "@type": "MusicEvent",
    name: show.name,
    startDate: show.start,
    endDate: show.end,
    performer: { "@id": new URL("/#band", site).href, "@type": "MusicGroup", name: "Ritus Ferae" },
    location: {
      "@type": "Place",
      name: show.venue,
      address: {
        "@type": "PostalAddress",
        streetAddress: d.street,
        addressRegion: d.region,
        postalCode: d.postal,
        addressLocality: show.city,
        addressCountry: show.country,
      },
    },
    image: show.flyer ? new URL(show.flyer, site).href : undefined,
    isAccessibleForFree: show.admission === "pending" || show.soldOut ? undefined : free,
    offers:
      free || show.tickets || (d.price && d.currency && show.admission !== "pending")
        ? {
            "@type": "Offer",
            url: show.tickets || site,
            price: d.price,
            priceCurrency: d.currency,
            availability: show.soldOut ? "https://schema.org/SoldOut" : undefined,
          }
        : undefined,
  };
}
