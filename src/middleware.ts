import { defineMiddleware } from "astro:middleware";

// Local Astro requests use the same handler as Netlify.
export const onRequest = defineMiddleware(async ({ request, url }, next) => {
  if (
    import.meta.env.DEV &&
    (url.pathname === "/sitemap-events.xml" ||
      url.pathname.startsWith("/conciertos/") ||
      url.pathname.startsWith("/en/shows/") ||
      url.pathname === "/api/shows" ||
      url.pathname.startsWith("/api/shows/"))
  ) {
    const { handleShows } = await import("../netlify/functions/shows.ts");
    return handleShows(request, {
      TRELLO_API_KEY: import.meta.env.TRELLO_API_KEY,
      TRELLO_TOKEN: import.meta.env.TRELLO_TOKEN,
      TRELLO_LIST_ID: import.meta.env.TRELLO_LIST_ID,
    });
  }
  return next();
});
