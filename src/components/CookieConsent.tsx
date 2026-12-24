import { useState } from "react";
import { Link } from "react-router-dom";
import { gemSamtykke, laesSamtykke, type Samtykke } from "@/lib/tracking";

// Samtykkeboks. Vises kun, når VITE_GTM_ID er sat. "Afvis" og "Accepter" er
// lige tydelige, og intet er valgt på forhånd: ellers er samtykket ikke gyldigt.

const KATEGORIER: { key: keyof Samtykke; navn: string; tekst: string }[] = [
  { key: "statistik", navn: "Statistik", tekst: "Viser os, hvordan siden bliver brugt." },
  { key: "marketing", navn: "Marketing", tekst: "Måler vores annoncer og gør dem mere relevante." },
];

const knap = "rounded-xl px-4 py-3 text-sm font-bold transition-colors";

export function CookieConsent({ onClose }: { onClose: () => void }) {
  const [valg, setValg] = useState<Samtykke>(
    () => laesSamtykke() ?? { statistik: false, marketing: false },
  );

  function gem(nytValg: Samtykke) {
    gemSamtykke(nytValg);
    onClose();
  }

  return (
    <section
      aria-label="Cookies"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-h-[85dvh] max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-softlg ring-1 ring-black/10"
    >
      <h2 className="text-lg font-extrabold text-ink">Må vi bruge cookies?</h2>
      <p className="mt-1.5 text-sm text-ink/70">
        Du vælger selv, og du kan ændre det igen nederst på siden. Læs mere i
        vores{" "}
        <Link to="/cookiepolitik" className="underline hover:text-ink">
          cookiepolitik
        </Link>
        .
      </p>

      <div className="mt-4 space-y-3">
        {KATEGORIER.map((k) => (
          <label key={k.key} className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={valg[k.key]}
              onChange={(e) => setValg({ ...valg, [k.key]: e.target.checked })}
              className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
            />
            <span className="text-sm text-ink/70">
              <strong className="block text-ink">{k.navn}</strong>
              {k.tekst}
            </span>
          </label>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => gem({ statistik: false, marketing: false })} className={`${knap} bg-ink text-white hover:bg-ink/85`}>
          Afvis alle
        </button>
        <button type="button" onClick={() => gem({ statistik: true, marketing: true })} className={`${knap} bg-ink text-white hover:bg-ink/85`}>
          Accepter alle
        </button>
        <button type="button" onClick={() => gem(valg)} className={`${knap} col-span-2 text-ink/70 hover:text-ink`}>
          Gem mit valg
        </button>
      </div>
    </section>
  );
}
