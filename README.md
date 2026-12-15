# Ritus Ferae

Official website of Ritus Ferae — dark medieval folk. Built with [Astro](https://astro.build) and Tailwind CSS 4.

## Requirements

- Node.js `>=22.23.4` (see `.nvmrc`; run `nvm use`)

## Setup

```sh
npm install
npm run dev
```

The site is served at http://localhost:4321 — Spanish at `/`, English at `/en/`.

## Scripts

| Command                | Description                                     |
| :--------------------- | :---------------------------------------------- |
| `npm run dev`          | Start the dev server                            |
| `npm run build`        | Build the static site to `dist/`                |
| `npm run preview`      | Preview the production build locally            |
| `npm run check`        | Type-check and validate with `astro check`      |
| `npm run format`       | Format all files with Prettier                  |
| `npm run format:check` | Verify formatting without writing (CI-friendly) |

## Content

Edit JSON entries in `src/content/{gallery,merch,videos}/` — schemas live in `src/content.config.ts`.
Social links are in `src/data/socials.ts`; UI strings in `src/i18n/{es,en}.ts`.

Use `https://ritusferae.com` for public links. Keep `astro.config.mjs` and `public/_redirects` aligned with the Netlify primary domain.

See `CLAUDE.md` for project conventions.

## Live shows

Use the Nuevos list on the Ritus Ferae 2027 board.
Set the start and due dates in Trello.
The site shows times in Mexico City time.
Use one field per line in the description.

```text
Lugar:
Ciudad:
País:
Boletos:
```

Fill the first three fields. Leave Boletos empty for free admission.
Use an HTTP or HTTPS URL for external tickets. Enter Agotado for sold-out shows.
Select a JPEG, PNG, or WebP attachment as the cover. Keep it under 4 MB.
The function ignores flyer URLs in descriptions.
Move cancelled events out of Nuevos.
Netlify can cache responses for five minutes. Reload the page to see changes.

## Netlify setup

Use Node.js from .nvmrc. Netlify reads the build command and output directory from netlify.toml.
Configure TRELLO_API_KEY and TRELLO_TOKEN for functions. Use a dedicated read-only token.
Set TRELLO_LIST_ID to override the default Nuevos list.
Keep local credentials in .env. See .env.example for the keys.
Restart the Astro server after changing environment variables.
Use npm run check:trello to verify local board access.
Run npm test and npm run check before deployment.
The Astro development server handles GET /api/shows and GET /api/shows/:id/flyer locally.
Use Netlify for both routes in production. A static file server cannot run the function.
