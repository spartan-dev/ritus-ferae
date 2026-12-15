import type { APIRoute } from "astro";
import { getAbsoluteLocaleUrl } from "astro:i18n";
import { locales } from "../i18n";

export const GET: APIRoute = () => {
  const pages = locales.map((locale) => `  <url><loc>${getAbsoluteLocaleUrl(locale)}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.join("\n")}
</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
