import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import ts from "typescript";

function browser(origin = "https://ritusferae.com", choice = "") {
  const buttons: Control[] = [];
  class Control {
    onclick = () => {};
    setAttribute() {}
    focus() {}
    append() {}
  }
  const scripts: { src: string }[] = [];
  const handlers: Record<string, () => void> = {};
  const window: { dataLayer?: Array<ArrayLike<unknown>>; addEventListener: () => void } = { addEventListener() {} };
  const document = {
    documentElement: { lang: "es" },
    cookie: "",
    createElement(tag: string) {
      const element = new Control();
      if (tag === "button") buttons.push(element);
      return element;
    },
    head: {
      append(script: { src: string }) {
        scripts.push(script);
      },
    },
    body: new Control(),
    addEventListener(name: string, handler: () => void) {
      handlers[name] = handler;
    },
  };
  const localStorage = {
    getItem: () => choice,
    setItem: (_key: string, value: string) => {
      choice = value;
    },
  };
  const source = readFileSync(new URL("../src/scripts/analytics.ts", import.meta.url), "utf8");
  const code = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  runInNewContext(code, { exports: {}, window, document, localStorage, location: { origin, pathname: "/" } });
  const [settings, accept, reject] = buttons;
  return {
    settings,
    accept,
    reject,
    scripts,
    lead: handlers["rf-contact-success"],
    events: () => window.dataLayer?.map((args) => Array.from(args)).filter((args) => args[0] === "event") ?? [],
  };
}
test("blocks analytics before consent and after rejection", () => {
  // Given
  const page = browser();
  assert.equal(page.scripts.length, 0);
  // When
  page.reject.onclick();
  page.lead();
  // Then
  assert.equal(page.scripts.length, 0);
  assert.equal(page.events().length, 0);
});
test("loads one tag, sends an anonymous lead event and respects withdrawal", () => {
  // Given
  const page = browser();
  // When
  page.accept.onclick();
  page.lead();
  page.settings.onclick();
  page.reject.onclick();
  page.lead();
  page.settings.onclick();
  page.accept.onclick();
  // Then
  assert.equal(page.scripts.length, 1);
  assert.match(page.scripts[0].src, /id=G-K5FHK6FZSV$/);
  assert.equal(JSON.stringify(page.events()), '[["event","generate_lead",{}]]');
});
test("honors saved consent only on the production origin", () => {
  // Given
  const choice = "yes";
  // When
  const local = browser("http://localhost:4321", choice);
  const production = browser("https://ritusferae.com", choice);
  // Then
  assert.equal(local.scripts.length, 0);
  assert.equal(production.scripts.length, 1);
});
