import assert from "node:assert/strict";
import { test } from "node:test";
import { musicEvent } from "../lib/event-schema.ts";
import type { Show } from "../lib/shows.ts";

const show: Show = {
  key: "abcdefgh",
  name: "Test event",
  admission: "free",
  details: { price: 0, currency: "MXN" },
  venue: "Test venue",
  city: "Ciudad de México",
  country: "México",
  start: "2027-01-17T01:00:00Z",
  end: "2027-01-17T06:00:00Z",
  tickets: null,
  flyer: "/api/shows/test/flyer",
  soldOut: false,
};

test("links a free event to the same band and flyer in both languages", () => {
  // Given
  const pages = ["https://example.org/", "https://example.org/en/"];
  // When
  const events = pages.map((page) => musicEvent(show, page));
  // Then
  assert.deepEqual(
    events.map((event) => event.offers?.url),
    pages,
  );
  assert.deepEqual(events[0].performer, events[1].performer);
  assert.equal(events[0].performer["@id"], "https://example.org/#band");
  assert.equal(events[0].image, "https://example.org/api/shows/test/flyer");
  assert.equal(events[0].isAccessibleForFree, true);
  assert.equal(events[0].offers?.price, 0);
});

test("excludes missing flyers and preserves ticket links", () => {
  // Given
  const tickets = "https://example.org/tickets";
  // When
  const event = musicEvent({ ...show, admission: "paid", details: {}, tickets, flyer: null }, "https://example.org/");
  // Then
  assert.equal(event.offers?.url, tickets);
  assert.equal(event.image, undefined);
  assert.equal(event.isAccessibleForFree, false);
});
