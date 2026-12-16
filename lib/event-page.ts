import type { Show } from "./shows.ts";
import { musicEvent } from "./event-schema.ts";

const origin = "https://ritusferae.com";
function escape(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
function address(show: Show, es: boolean): string {
  return origin + (es ? "/conciertos/" : "/en/shows/") + show.key;
}
export function sitemap(shows: Show[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${shows.flatMap((show) => [true, false].map((es) => `<url><loc>${address(show, es)}</loc></url>`)).join("")}</urlset>`;
}

export function eventPage(show: Show | undefined, es: boolean): string {
  const back = `<a href="${es ? "/" : "/en/"}#shows">← ${es ? "Conciertos" : "Shows"}</a>`;
  const head = `<!DOCTYPE html><html lang="${es ? "es" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/event.css"><link rel="icon" href="/favicon.svg">`;
  if (!show)
    return (
      head +
      `<title>404 · Ritus Ferae</title></head><body><nav>${back}</nav><h1>${es ? "Concierto no disponible" : "Show unavailable"}</h1></body></html>`
    );
  const url = address(show, es);
  const d = show.details;
  const title = escape(show.name);
  const locale = es ? "es-MX" : "en-GB";
  const timeZone = "America/Mexico_City";
  const hours = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
  const date = new Date(show.start).toLocaleDateString(locale, { dateStyle: "full", timeZone });
  const time = hours.format(new Date(show.start)) + " – " + hours.format(new Date(show.end));
  const place = escape(
    [d.street, d.postal, show.city, d.region !== show.city ? d.region : null, show.country].filter(Boolean).join(", "),
  );
  const labels = {
    free: es ? "Entrada gratis" : "Free admission",
    pending: es ? "Entrada por confirmar" : "Admission to be confirmed",
    sold: es ? "Agotado" : "Sold out",
    paid: d.price && d.currency ? `$${d.price} ${d.currency}` : es ? "Entrada de pago" : "Paid admission",
  };
  const schema = JSON.stringify({ ...musicEvent(show, url), url }).replaceAll("<", "\\u003c");
  const link = (href: string, label: string, directions = false) =>
    `<a${directions ? " data-directions" : ""} href="${escape(href)}" rel="noreferrer">${escape(label)} ↗</a>`;
  const summary = escape(d.description || [show.venue, date, time, show.city].join(" · "));
  return (
    head +
    `<title>${title} · Ritus Ferae</title>
 <meta name="description" content="${summary}"><link rel="canonical" href="${url}">
 <link rel="alternate" hreflang="es" href="${address(show, true)}"><link rel="alternate" hreflang="en" href="${address(show, false)}">
 <meta property="og:title" content="${title}"><meta property="og:url" content="${url}"><meta property="og:description" content="${summary}"><meta property="og:image" content="${origin}${show.flyer || "/brand/og-image.jpg"}">
 <script type="application/ld+json">${schema}</script><link rel="stylesheet" href="/consent.css"><script type="module" src="/analytics.js"></script></head>
 <body><nav>${back}<img src="/brand/LETRAS.png" alt="Ritus Ferae"><a href="${es ? "/en/shows/" : "/conciertos/"}${show.key}">${es ? "EN" : "ES"}</a></nav>
 <main><article><time datetime="${escape(show.start)}">${date}</time><h1>${title}</h1>
 <strong>${time} · ${es ? "Hora de CDMX" : "Mexico City time"}</strong>
 <p>${escape(show.venue)}<br>${place}</p>
 <section><b>${labels[show.admission]}</b>
 ${show.tickets ? link(show.tickets, es ? "Boletos" : "Tickets") : ""}
 ${d.maps ? link(d.maps, es ? "Cómo llegar" : "Directions", true) : ""}</section>
 ${d.description ? `<p lang="es">${summary}</p>` : ""}
 ${d.organizer ? `<p>${es ? "Organiza" : "Organized by"} · ${d.website ? link(d.website, d.organizer) : escape(d.organizer)}</p>` : ""}
 ${link("https://wa.me/?text=" + encodeURIComponent(show.name + " " + url), es ? "Compartir en WhatsApp" : "Share on WhatsApp")}
 </article>${show.flyer ? `<a class="poster" href="${show.flyer}"><img src="${show.flyer}" alt="${es ? "Cartel" : "Poster"} · ${title}"></a>` : ""}</main></body></html>`
  );
}
