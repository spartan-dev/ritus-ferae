import type { Show } from "./shows.ts";

export function musicEvent(show: Show, site: string) {
  return {
    "@type": "MusicEvent",
    name: `Ritus Ferae — ${show.venue}`,
    startDate: show.start,
    endDate: show.end,
    performer: { "@id": new URL("/#band", site).href, "@type": "MusicGroup", name: "Ritus Ferae" },
    location: {
      "@type": "Place",
      name: show.venue,
      address: { "@type": "PostalAddress", addressLocality: show.city, addressCountry: show.country },
    },
    image: show.flyer ? new URL(show.flyer, site).href : undefined,
    isAccessibleForFree: !show.soldOut && !show.tickets,
    offers: show.tickets ? { "@type": "Offer", url: show.tickets } : undefined,
  };
}
