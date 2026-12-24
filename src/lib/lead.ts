// Afsendelse af salgsformularen fra browseren. Serverdelen ligger i
// src/server/lead.ts, og LeadInput derfra er den fælles kontrakt.

import type { LeadInput } from "@/server/lead";
import { API_BASE } from "./api";
import type { LookupState } from "./useVehicleLookup";

const TIMEOUT_MS = 45_000;
const MAX_SIDE = 1600;

// Annonce-parametre læses, når siden åbnes, fordi de forsvinder ved første
// sideskift. De ligger kun i hukommelsen: at gemme dem på enheden ville kræve
// samtykke.
const KILDE_FELTER = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
  "gclid", "fbclid",
];

function laesKilde(): Record<string, string> {
  const params = new URLSearchParams(window.location.search);
  const kilde: Record<string, string> = { landingsside: window.location.pathname };
  for (const felt of KILDE_FELTER) {
    const value = params.get(felt);
    if (value) kilde[felt] = value.slice(0, 500);
  }
  return kilde;
}

const KILDE = laesKilde();

/** Bildata fra opslaget, men kun hvis de hører til den plade, der sendes. */
export function bilFelter(opslag: LookupState, plade: string): Record<string, string> {
  const bil = opslag.vehicle;
  if (opslag.status !== "found" || !bil || opslag.plate !== plade) return {};
  const felter: Record<string, string | number | undefined | null> = {
    bil_maerke: bil.brand,
    bil_model: bil.model,
    bil_variant: bil.variant,
    bil_aargang: bil.year,
    bil_braendstof: bil.fuel,
    bil_farve: bil.colour,
    bil_vin: bil.vin,
    bil_status: bil.status,
    bil_foerste_reg: bil.firstRegistration,
    bil_km_ved_syn: bil.mileage,
    bil_km_syn_dato: bil.mileageDate,
    bil_hk: bil.hp,
    bil_motor_liter: bil.litres,
    bil_koeretoejstype: bil.type,
    bil_naeste_syn: bil.nextInspection,
    bil_leasing: bil.isLeasing ? "ja" : "nej",
    bil_hentet: opslag.fetchedAt,
  };
  return Object.fromEntries(
    Object.entries(felter)
      .filter(([, v]) => v !== undefined && v !== null && v !== "")
      .map(([k, v]) => [k, String(v).slice(0, 200)]),
  );
}

/**
 * Skalér billedet ned før upload. Et mobilfoto fylder let 5-10 MB, og seks af
 * dem på mobilnet ville tage minutter. Kan browseren ikke læse formatet (HEIC
 * uden for Safari), sendes originalen.
 */
async function skaler(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const faktor = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * faktor);
    canvas.height = Math.round(bitmap.height * faktor);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    return blob ? new File([blob], "billede.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export type LeadResultat = { ok: true; billederGemt: number } | { ok: false };

export async function sendLead(
  lead: Omit<LeadInput, "kilde">,
  billeder: File[] = [],
): Promise<LeadResultat> {
  try {
    const form = new FormData();
    form.set("data", JSON.stringify({ ...lead, kilde: KILDE }));
    for (const fil of await Promise.all(billeder.map(skaler))) {
      form.append("billeder", fil);
    }
    const response = await fetch(`${API_BASE}/api/lead`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return { ok: false };
    // Statisk hosting kan svare 200 med HTML. Kun vores eget svar tæller.
    const body: { ok?: boolean; billederGemt?: number } = await response.json();
    return body.ok === true
      ? { ok: true, billederGemt: body.billederGemt ?? 0 }
      : { ok: false };
  } catch {
    return { ok: false };
  }
}
