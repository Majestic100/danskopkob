// Sporing via Google Tag Manager, og kun efter samtykke.
//
// Uden VITE_GTM_ID er alt her slået fra: intet script, intet banner, ingen
// cookies. Med et id hentes GTM først, når den besøgende har sagt ja til mindst
// én kategori, og Consent Mode fortæller Googles tags hvilke.

export const GTM_ID = import.meta.env.VITE_GTM_ID ?? "";
export const TRACKING_ENABLED = GTM_ID !== "";

const STORAGE_KEY = "mbp-samtykke";

export interface Samtykke {
  statistik: boolean;
  marketing: boolean;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function laesSamtykke(): Samtykke | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const { statistik, marketing } = JSON.parse(raw);
    return { statistik: statistik === true, marketing: marketing === true };
  } catch {
    return null;
  }
}

/** Gem valget. Trækkes et ja tilbage, genindlæses siden, så scripts stopper. */
export function gemSamtykke(valg: Samtykke) {
  const før = laesSamtykke();
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...valg, tid: new Date().toISOString() }),
    );
  } catch {
    // Privat browsing uden lager: valget gælder så kun denne sidevisning.
  }
  if ((før?.statistik && !valg.statistik) || (før?.marketing && !valg.marketing)) {
    window.location.reload();
    return;
  }
  startSporing(valg);
}

let startet = false;

export function startSporing(valg: Samtykke | null) {
  if (!TRACKING_ENABLED || !valg || (!valg.statistik && !valg.marketing)) return;
  window.dataLayer = window.dataLayer ?? [];
  // Consent Mode kræver, at kommandoen er et arguments-objekt, ikke et array.
  const gtag: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  const marketing = valg.marketing ? "granted" : "denied";
  gtag("consent", startet ? "update" : "default", {
    analytics_storage: valg.statistik ? "granted" : "denied",
    ad_storage: marketing,
    ad_user_data: marketing,
    ad_personalization: marketing,
  });
  if (startet) return;
  startet = true;
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  document.head.appendChild(script);
}

/** Send en hændelse. Aldrig navn, telefon, mail eller nummerplade. */
export function track(event: string) {
  if (startet) window.dataLayer?.push({ event });
}
