import { eventPage, sitemap } from "../../lib/event-page.ts";
import { idPattern, upcomingCards } from "../../lib/shows.ts";

export const config = {
  path: ["/api/shows", "/api/shows/:id/flyer", "/conciertos/:key", "/en/shows/:key", "/sitemap-events.xml"],
};
const cache = {
  "Cache-Control": "public, max-age=0, must-revalidate",
  "Netlify-CDN-Cache-Control": "public, s-maxage=300",
};
function problem(status: number, error: string, message: string): Response {
  return Response.json({ error, message }, { status, headers: { "Cache-Control": "no-store" } });
}

function settings(env: Record<string, string | undefined>) {
  const { TRELLO_API_KEY: key, TRELLO_TOKEN: token, TRELLO_LIST_ID: list = "6b209c318a827e9d07d78c23" } = env;
  if (!key || !token || !idPattern.test(list) || ![key, token].every((value) => /^[\w-]+$/.test(value)))
    throw new Error("Check the Trello API key, token and list ID.");
  return { list, headers: { Authorization: `OAuth oauth_consumer_key="${key}", oauth_token="${token}"` } };
}

async function trello(path: string, headers: HeadersInit): Promise<Response> {
  return fetch(`https://api.trello.com${path}`, { headers, redirect: "manual", signal: AbortSignal.timeout(8000) });
}

async function image(path: string, headers: HeadersInit): Promise<Response> {
  let result = await trello(path, headers);
  const location = result.headers.get("location");
  if (location && result.status >= 300 && result.status < 400) {
    const target = new URL(location);
    if (target.protocol !== "https:" || !target.hostname.endsWith(".amazonaws.com"))
      throw new Error("Check the Trello attachment host.");
    result = await fetch(target, { redirect: "error", signal: AbortSignal.timeout(8000) });
  }
  const type = result.headers.get("content-type")?.split(";")[0] ?? "";
  if (!result.ok || !["image/png", "image/jpeg", "image/webp"].includes(type))
    return problem(404, "no_image", "Flyer unavailable.");
  const bytes = await result.arrayBuffer();
  if (bytes.byteLength > 4_000_000) return problem(413, "too_large", "Use a smaller flyer.");
  return new Response(bytes, { headers: { ...cache, "Content-Type": type, "X-Content-Type-Options": "nosniff" } });
}

export async function handleShows(request: Request, env: Record<string, string | undefined>): Promise<Response> {
  if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
  const path = new URL(request.url).pathname;
  const detail = /^\/(conciertos|en\/shows)\/([a-zA-Z0-9]{8}|[a-f0-9]{24})\/?$/.exec(path);
  if (
    !detail &&
    path !== "/sitemap-events.xml" &&
    path !== "/api/shows" &&
    !/^\/api\/shows\/[a-f0-9]{24}\/flyer$/.test(path)
  )
    return problem(404, "not_found", "Unknown show route.");
  try {
    const { list, headers } = settings(env);
    const result = await trello(
      `/1/lists/${list}/cards?filter=open&fields=shortLink,desc,start,due,dueComplete,closed,idAttachmentCover&attachments=cover&attachment_fields=url,isUpload,bytes`,
      headers,
    );
    if (!result.ok) throw new Error(`Trello returned HTTP ${result.status}. Check list access.`);
    const cards = upcomingCards(await result.json(), Date.now());
    if (path === "/api/shows") return Response.json({ data: cards.map((card) => card.show) }, { headers: cache });
    if (path === "/sitemap-events.xml")
      return new Response(sitemap(cards.map((c) => c.show)), {
        headers: { ...cache, "Content-Type": "application/xml; charset=utf-8" },
      });
    if (detail) {
      const show = cards.find((c) => c.show.key === detail[2])?.show;
      return new Response(eventPage(show, detail[1] === "conciertos"), {
        status: show ? 200 : 404,
        headers: { ...cache, "Content-Type": "text/html; charset=utf-8" },
      });
    }
    const card = cards.find((card) => card.show.flyer === path);
    if (!card?.download) return problem(404, "not_found", "No flyer for this show.");
    return await image(card.download, headers);
  } catch (cause) {
    const error = new Error("Cannot load shows. Check Trello credentials, list and network.", { cause });
    console.error(error.message, cause instanceof Error ? cause.name : "");
    return problem(502, "unavailable", "Could not load shows. Try again later.");
  }
}
export function shows(request: Request): Promise<Response> {
  return handleShows(request, process.env);
}
export { shows as default };
