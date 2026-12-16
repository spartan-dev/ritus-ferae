import type { APIRoute } from "astro";
import ts from "typescript";
import source from "../scripts/analytics.ts?raw";

// Serve one browser module to both Astro pages and Netlify event pages.
export const GET: APIRoute = () =>
  new Response(
    ts.transpileModule(source, {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    }).outputText,
    { headers: { "Content-Type": "text/javascript; charset=utf-8" } },
  );
