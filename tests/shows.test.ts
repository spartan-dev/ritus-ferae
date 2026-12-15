import { test } from "node:test";
import assert from "node:assert/strict";
import { upcomingCards } from "../lib/shows.ts";
import { handleShows } from "../netlify/functions/shows.ts";

const now = Date.parse("2027-01-17T03:00:00Z");
const card = {
  id: "a".repeat(24),
  desc: "Lugar: Foro\nCiudad: Ciudad de México\nPaís: México\nBoletos:\nFlyer: https://example.com/private",
  start: "2027-01-17T01:00:00Z",
  due: "2027-01-17T06:00:00Z",
};

test("keeps a show with unconfirmed admission until it ends and ignores private fields", () => {
  // Given
  const cards = [card];
  // When
  const [result] = upcomingCards(cards, now);
  // Then
  assert.deepEqual(JSON.parse(JSON.stringify(result.show)), {
    key: card.id,
    name: "Ritus Ferae — Foro",
    admission: "pending",
    details: {},
    venue: "Foro",
    city: "Ciudad de México",
    country: "México",
    soldOut: false,
    tickets: null,
    flyer: null,
    start: card.start,
    end: card.due,
  });
  assert.deepEqual(upcomingCards(cards, Date.parse(card.due)), []);
});

test("orders shows by start time and preserves external ticket links", () => {
  // Given
  const second = {
    ...card,
    start: "2027-01-17T04:00:00Z",
    desc: card.desc.replace("Boletos:", "Boletos: https://example.com/tickets"),
  };
  // When
  const results = upcomingCards([second, card], now);
  // Then
  assert.deepEqual(
    results.map((item) => item.show.tickets),
    [null, "https://example.com/tickets"],
  );
});

test("excludes invalid dates, incomplete cards and unsafe ticket links", () => {
  // Given
  const cards = [
    null,
    { ...card, desc: "" },
    { ...card, start: "bad" },
    { ...card, closed: true },
    { ...card, desc: card.desc.replace("Boletos:", "Boletos: javascript:void(0)") },
  ];
  // When
  const items = upcomingCards(cards, now);
  // Then
  assert.equal(items.length, 0);
});

test("rejects a flyer outside the configured list without requesting the attachment", async (context): Promise<void> => {
  // Given
  const api = context.mock.method(globalThis, "fetch", async (): Promise<Response> => Response.json([]));
  const request = new Request("https://example.com/api/shows/" + card.id + "/flyer");
  // When
  const result = await handleShows(request, { TRELLO_API_KEY: "test", TRELLO_TOKEN: "test" });
  // Then
  assert.equal(result.status, 404);
  assert.equal(api.mock.callCount(), 1);
});

test("does not send the Trello authorization header to storage", async (context): Promise<void> => {
  // Given
  const id = "b".repeat(24);
  const attachment = {
    id,
    isUpload: true,
    bytes: 10,
    url: "https://trello.com/1/cards/" + card.id + "/attachments/" + id + "/download/image.jpg",
  };
  const current = { ...card, idAttachmentCover: id, attachments: [attachment] };
  context.mock.method(Date, "now", () => now);
  const requests: Request[] = [];
  context.mock.method(globalThis, "fetch", async (url: string, init: RequestInit): Promise<Response> => {
    requests.push(new Request(url, init));
    if (requests.length === 1) return Response.json([current]);
    if (requests.length === 2) return Response.redirect("https://storage.amazonaws.com/image.jpg");
    return new Response("image", { headers: { "Content-Type": "image/jpeg" } });
  });
  // When
  const result = await handleShows(new Request("https://example.com/api/shows/" + card.id + "/flyer"), {
    TRELLO_API_KEY: "test",
    TRELLO_TOKEN: "test",
  });
  // Then
  assert.equal(result.status, 200);
  assert.equal(requests.length, 3);
  assert.equal(requests[2].headers.has("Authorization"), false);
});

test("distinguishes a sold-out show from free admission", () => {
  // Given
  const sold = { ...card, desc: card.desc.replace("Boletos:", "Boletos: Agotado") };
  // When
  const [result] = upcomingCards([sold], now);
  // Then
  assert.equal(result.show.soldOut, true);
  assert.equal(result.show.tickets, null);
});

test("renders one accessible event with safe structured data in both languages", async (context): Promise<void> => {
  // Given
  const item = {
    ...card,
    shortLink: "abcd1234",
    desc:
      card.desc +
      "\nEvento: Test </script>\nDescripción: Live\nOrganizador: Venue\nEntrada: Gratis\nMoneda: MXN\nCódigo postal: 06010\nGoogle Maps: javascript:alert(1)",
  };
  context.mock.method(Date, "now", () => now);
  context.mock.method(globalThis, "fetch", async (): Promise<Response> => Response.json([item]));
  const get = (path: string) =>
    handleShows(new Request("https://example.org/" + path), { TRELLO_API_KEY: "test", TRELLO_TOKEN: "test" });
  // When
  const pages = await Promise.all(
    ["conciertos/abcd1234", "en/shows/abcd1234", "sitemap-events.xml", "conciertos/zzzzzzzz"].map(get),
  );
  // Then
  for (const page of pages.slice(0, 2)) {
    const html = await page.text();
    assert.equal(page.status, 200);
    assert.match(html, /Test &lt;\/script&gt;/);
    assert.doesNotMatch(html, /javascript:|private|Test <\/script>/);
    const data = JSON.parse(html.split('application/ld+json">')[1].split("</script>")[0]);
    assert.equal(data.location.address.postalCode, "06010");
    assert.equal(data.organizer.name, "Venue");
    assert.equal(data.offers.price, 0);
    assert.equal(data.description, "Live");
    assert.equal(data.eventStatus, "https://schema.org/EventScheduled");
  }
  assert.match(await pages[2].text(), /conciertos\/abcd1234/);
  assert.equal(pages[3].status, 404);
});
