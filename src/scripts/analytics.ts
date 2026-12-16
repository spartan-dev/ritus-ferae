const measurement = "G-K5FHK6FZSV";
const preference = "rf-analytics-v1";
const es = document.documentElement.lang.startsWith("es");
const host = window as Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } & Partial<
    Record<`ga-disable-${typeof measurement}`, boolean>
  >;
const disable = `ga-disable-${measurement}` as const;
let enabled = false;
let loaded = false;
function gtag(..._args: unknown[]): void {
  (host.dataLayer ??= []).push(arguments);
}
function track(name: string, params: Record<string, string> = {}): void {
  if (enabled) gtag("event", name, params);
}
function start(): void {
  if (enabled || location.origin !== "https://ritusferae.com") return;
  enabled = true;
  host[disable] = false;
  if (loaded) {
    gtag("consent", "update", { analytics_storage: "granted" });
    return;
  }
  loaded = true;
  host.gtag = gtag;
  gtag("consent", "default", {
    analytics_storage: "granted",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  gtag("js", new Date());
  gtag("config", measurement, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: location.origin + location.pathname,
  });
  const tag = document.createElement("script");
  tag.async = true;
  tag.src = "https://www.googletagmanager.com/gtag/js?id=" + measurement;
  document.head.append(tag);
}
function stop(): void {
  enabled = false;
  host[disable] = true;
  if (loaded) gtag("consent", "update", { analytics_storage: "denied" });
  for (const item of document.cookie.split(";")) {
    const key = item.trim().split("=")[0];
    if (!/^_ga(?:_[A-Za-z0-9]+)?$/.test(key)) continue;
    for (const domain of ["", "; Domain=ritusferae.com"]) document.cookie = key + "=; Max-Age=0; Path=/" + domain;
  }
}
function readChoice(): string | null {
  try {
    return localStorage.getItem(preference);
  } catch {
    return null;
  }
}
function setup(): void {
  const panel = document.createElement("aside");
  panel.id = "rf-consent";
  const title = es ? "Preferencias de privacidad" : "Privacy settings";
  panel.setAttribute("aria-label", title);
  const message = document.createElement("p");
  message.textContent = es
    ? "¿Aceptas las cookies de Google Analytics para medir visitas y clics? Puedes cambiar tu decisión al pie de la página."
    : "Allow Google Analytics cookies to measure visits and clicks? You can change your choice at the bottom of the page.";
  const settings = document.createElement("button");
  settings.id = "rf-settings";
  settings.textContent = title;
  settings.setAttribute("aria-controls", panel.id);
  const accept = document.createElement("button");
  accept.textContent = es ? "Aceptar" : "Accept";
  const reject = document.createElement("button");
  reject.textContent = es ? "Rechazar" : "Decline";
  panel.append(message, reject, accept);
  document.body.append(settings, panel);
  function open(value: boolean): void {
    panel.hidden = !value;
    settings.setAttribute("aria-expanded", String(value));
  }
  let editing = false;
  settings.onclick = () => {
    editing = true;
    open(true);
    reject.focus();
  };
  function choose(allow: boolean): void {
    try {
      localStorage.setItem(preference, allow ? "yes" : "no");
    } catch {
      /* Keep the choice for this page only. */
    }
    open(false);
    if (editing) settings.focus({ preventScroll: true });
    if (allow) start();
    else stop();
  }
  accept.onclick = () => choose(true);
  reject.onclick = () => choose(false);
  const choice = readChoice();
  open(choice !== "yes" && choice !== "no");
  if (choice === "yes") start();
  window.addEventListener("storage", (event) => {
    if (event.key !== preference && event.key !== null) return;
    if (readChoice() !== "yes") stop();
  });
  document.addEventListener("rf-contact-success", () => track("generate_lead"));
  document.addEventListener(
    "click",
    (event) => {
      if (!(event.target instanceof Element)) return;
      const a = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!a) return;
      if (a.dataset.item) track("merch_click", { item_id: a.dataset.item });
      else if (a.dataset.video) track("video_click", { video_id: a.dataset.video });
      else if (a.closest("#contact") && a.hostname === "wa.me") track("whatsapp_click");
      else if (a.hostname === "open.spotify.com") track("spotify_click");
      else if (a.hasAttribute("data-directions")) track("directions_click");
    },
    true,
  );
}
setup();
export {};
