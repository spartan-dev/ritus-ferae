export type Show = {
  venue: string;
  city: string;
  country: string;
  start: string;
  end: string;
  soldOut: boolean;
  tickets: string | null;
  flyer: string | null;
};

type Card = { show: Show; download: string | null };
export const idPattern = /^[0-9a-f]{24}$/;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

function cover(card: Record<string, unknown>): string | null {
  const id = card.idAttachmentCover;
  if (typeof id !== "string" || !idPattern.test(id) || !Array.isArray(card.attachments)) return null;
  const file: unknown = card.attachments.find((item: unknown) => isObject(item) && item.id === id);
  if (
    !isObject(file) ||
    file.isUpload !== true ||
    typeof file.url !== "string" ||
    typeof file.bytes !== "number" ||
    file.bytes > 4_000_000
  )
    return null;
  if (!URL.canParse(file.url)) return null;
  const path = new URL(file.url).pathname;
  const prefix = `/1/cards/${card.id}/attachments/${id}/download/`;
  if (!path.startsWith(prefix) || !/^[-a-zA-Z0-9_.%~]+$/.test(path.slice(prefix.length))) return null;
  return path;
}

function parseCard(card: unknown, now: number): Card | null {
  if (
    !isObject(card) ||
    typeof card.id !== "string" ||
    !idPattern.test(card.id) ||
    card.closed ||
    card.dueComplete ||
    typeof card.desc !== "string" ||
    typeof card.start !== "string" ||
    typeof card.due !== "string"
  )
    return null;
  const start = Date.parse(card.start);
  const end = Date.parse(card.due);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || end <= now) return null;
  const fields = new Map<string, string>();
  for (const line of card.desc.split(/\r?\n/)) {
    const colon = line.indexOf(":");
    if (colon > 0) fields.set(line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim());
  }
  const venue = fields.get("lugar"),
    city = fields.get("ciudad"),
    country = fields.get("país") || fields.get("pais");
  if (!venue || !city || !country) return null;
  const admission = fields.get("boletos");
  const soldOut = admission?.toLowerCase() === "agotado";
  const tickets = soldOut ? null : admission || null;
  if (tickets && (!URL.canParse(tickets) || !/^https?:\/\//i.test(tickets))) return null;
  const download = cover(card);
  return {
    download,
    show: {
      venue,
      city,
      country,
      start: card.start,
      end: card.due,
      soldOut,
      tickets,
      flyer: download ? `/api/shows/${card.id}/flyer` : null,
    },
  };
}

export function upcomingCards(data: unknown, now: number): Card[] {
  if (!Array.isArray(data)) throw new Error("Expected a Trello card array. Check the list API.");
  return data
    .map((item: unknown) => parseCard(item, now))
    .filter((item) => item !== null)
    .sort((a, b) => Date.parse(a.show.start) - Date.parse(b.show.start));
}
