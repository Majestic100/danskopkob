// Modtager salgsformularen og sender den videre til leadsystemet.
//
// Formularen sendes to gange med samme leadId: først efter trin 1 (kontakt), så
// et afbrudt trin 2 ikke koster leadet, og igen efter trin 2 med alle
// oplysninger. Modtageren skal derfor opdatere på leadId og ikke oprette dobbelt.
//
// Leadsystemet er en webhook-adresse i LEAD_WEBHOOK_URL. Det kan være en
// "Inbound Webhook" i GHL, et scenarie i Make eller noget helt tredje, uden at
// koden her skal ændres.
//
// Den vigtigste regel: vi svarer kun ok, når webhooken har kvitteret. Ellers
// ser brugeren en fejl og et telefonnummer, frem for et "tak" der ikke passer.

import { z } from "zod";

import { isValidPhone, isValidEmail } from "../lib/form";
import { isValidPlate, normalizePlate } from "../lib/plate";

export const MAX_IMAGES = 6;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_BODY_BYTES = 40 * 1024 * 1024;
const WEBHOOK_TIMEOUT_MS = 10_000;

/** Ingen SVG: den kan indeholde scripts og ville blive vist fra vores domæne. */
const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

/** Den del af et R2-bucket, vi bruger. Gør det nemt at teste uden Cloudflare. */
export interface ImageBucket {
  put(
    key: string,
    value: ArrayBuffer,
    options: { httpMetadata: { contentType: string } },
  ): Promise<unknown>;
  get(key: string): Promise<{
    body: ReadableStream;
    httpMetadata?: { contentType?: string };
  } | null>;
}

export interface LeadEnv {
  LEAD_WEBHOOK_URL?: string;
  /** R2-bucket til billeder. Valgfri: uden den når leadet frem uden billeder. */
  BILLEDER?: ImageBucket;
}

const short = z.string().trim().max(200);

const LeadSchema = z.object({
  leadId: z.uuid(),
  trin: z.union([z.literal(1), z.literal(2)]),
  nummerplade: z.string().max(20).refine(isValidPlate),
  navn: z.string().trim().min(2).max(120),
  email: z.string().trim().max(200).refine(isValidEmail),
  telefon: z.string().trim().max(30).refine(isValidPhone),
  km: short.default(""),
  hvornaar: short.default(""),
  stand: z.string().trim().max(4000).default(""),
  pris: short.default(""),
  /** bil_maerke, bil_model osv. fra nummerplade-opslaget. */
  bil: z.record(z.string().regex(/^bil_[a-z_]{1,30}$/), short).default({}),
  /** utm_source, gclid osv. */
  kilde: z.record(z.string().regex(/^[a-z_]{1,30}$/), z.string().max(500)).default({}),
  /** Skjult felt. Mennesker ser det ikke, simple bots udfylder det. */
  hjemmeside: z.string().max(500).default(""),
});

export type LeadInput = z.input<typeof LeadSchema>;

/** +4512345678, uanset om brugeren skrev +45, 0045 eller ingen landekode. */
export function toE164(phone: string): string {
  return `+45${phone.replace(/\D/g, "").slice(-8)}`;
}

/** POST /api/lead. multipart/form-data med `data` (JSON) og evt. `billeder`. */
export async function handleLead(request: Request, env: LeadEnv): Promise<Response> {
  if (!env.LEAD_WEBHOOK_URL) {
    console.error("LEAD_WEBHOOK_URL mangler i miljøet, leads kan ikke modtages");
    return error("unavailable", "Formularen kan ikke sendes lige nu", 503);
  }
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_BODY_BYTES) {
    return error("invalid_input", "Billederne fylder for meget", 413);
  }

  let form: FormData;
  let raw: unknown;
  try {
    form = await request.formData();
    raw = JSON.parse(String(form.get("data")));
  } catch {
    return error("invalid_input", "Ugyldigt indhold", 400);
  }

  const parsed = LeadSchema.safeParse(raw);
  if (!parsed.success) {
    return error("invalid_input", "Tjek felterne og prøv igen", 400);
  }
  const lead = parsed.data;

  const files = form
    .getAll("billeder")
    .filter((f): f is File => typeof f !== "string")
    .slice(0, MAX_IMAGES);
  const imageUrls = await storeImages(files, lead.leadId, env, new URL(request.url).origin);

  const payload = {
    leadId: lead.leadId,
    trin: lead.trin,
    navn: lead.navn,
    email: lead.email,
    telefon: toE164(lead.telefon),
    nummerplade: normalizePlate(lead.nummerplade),
    km: lead.km,
    hvornaar: lead.hvornaar,
    stand: lead.stand,
    forventet_pris: lead.pris,
    ...lead.bil,
    ...prefixKeys(lead.kilde, "kilde_"),
    // Ét felt med et link pr. linje, så det kan sættes direkte ind i et
    // tekstfelt i et CRM.
    billeder: imageUrls.join("\n"),
    billeder_antal: imageUrls.length,
    billeder_mistet: files.length - imageUrls.length,
    // Mærkes i stedet for at blive smidt væk: en browsers autofyld kan ramme
    // feltet, og et rigtigt lead må aldrig forsvinde i stilhed.
    mulig_spam: lead.hjemmeside !== "",
    sendt: new Date().toISOString(),
  };

  try {
    const response = await fetch(env.LEAD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
  } catch (e) {
    // Kun årsagen logges, aldrig personoplysninger eller webhook-adressen.
    const reason = e instanceof Error ? `${e.name}: ${e.message}` : "ukendt";
    console.error(
      `lead ${lead.leadId} trin ${lead.trin} nåede ikke frem: ${reason.split(env.LEAD_WEBHOOK_URL).join("[webhook]")}`,
    );
    return error("unavailable", "Formularen kan ikke sendes lige nu", 502);
  }

  return json({ ok: true, billederGemt: imageUrls.length }, 200);
}

async function storeImages(
  files: File[],
  leadId: string,
  env: LeadEnv,
  origin: string,
): Promise<string[]> {
  if (files.length === 0) return [];
  const bucket = env.BILLEDER;
  if (!bucket) {
    console.warn("BILLEDER er ikke sat op, billeder kan ikke gemmes");
    return [];
  }
  const results = await Promise.all(
    files.map(async (file) => {
      const extension = IMAGE_EXTENSIONS[file.type];
      if (!extension || file.size > MAX_IMAGE_BYTES) return null;
      // Et tilfældigt id pr. billede gør linket umuligt at gætte.
      const key = `${leadId}/${crypto.randomUUID()}.${extension}`;
      try {
        await bucket.put(key, await file.arrayBuffer(), {
          httpMetadata: { contentType: file.type },
        });
        return `${origin}/api/billede/${key}`;
      } catch {
        console.error(`billede til lead ${leadId} kunne ikke gemmes`);
        return null;
      }
    }),
  );
  return results.filter((url): url is string => url !== null);
}

const IMAGE_PATH = /^\/api\/billede\/([0-9a-f-]{36}\/[0-9a-f-]{36}\.[a-z]{3,4})$/;

/** Billednøglen fra stien, eller null hvis det ikke er en billedadresse. */
export function imageKeyFromPath(pathname: string): string | null {
  return pathname.match(IMAGE_PATH)?.[1] ?? null;
}

/** GET /api/billede/<leadId>/<id>. Linket sendes kun til leadsystemet. */
export async function handleImage(key: string, env: LeadEnv): Promise<Response> {
  const object = await env.BILLEDER?.get(key);
  if (!object) return error("not_found", "Billedet findes ikke", 404);
  return new Response(object.body, {
    headers: {
      "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}

function prefixKeys(values: Record<string, string>, prefix: string) {
  return Object.fromEntries(Object.entries(values).map(([k, v]) => [prefix + k, v]));
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function error(code: string, message: string, status: number): Response {
  return json({ error: { code, message } }, status);
}
