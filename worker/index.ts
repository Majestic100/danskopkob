// Cloudflare Worker-adapter.
//
// Bruges, hvis sitet bliver liggende på GitHub Pages, og serverlaget i stedet
// deployes for sig, fx på api.minbilpris.dk. Al logik ligger i
// src/server/; her håndteres kun routing, CORS og antal kald pr. besøgende.
//
// CORS er nødvendigt i netop denne opsætning, fordi browseren så kalder et
// andet domæne end det, siden ligger på. Vælges Vercel i stedet, ligger
// /api/* på samme domæne, og hele CORS-delen er overflødig.

import { handleVehicleLookup, regnrFromPath, type Env } from "../src/server/api";
import {
  handleImage,
  handleLead,
  imageKeyFromPath,
  type LeadEnv,
} from "../src/server/lead";

/** Kun vores egne domæner må kalde API'et fra en browser. */
const ALLOWED_ORIGINS = [
  "https://minbilpris.dk",
  "https://www.minbilpris.dk",
  "http://localhost:5173",
];

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

/** Cloudflares rate limiter. Tæller pr. nøgle og pr. datacenter. */
interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface WorkerEnv extends Env, LeadEnv {
  OPSLAG_LIMITER?: RateLimiter;
  LEAD_LIMITER?: RateLimiter;
}

/** Sandt, hvis den besøgende har brugt sin kvote for det seneste minut. */
async function isLimited(limiter: RateLimiter | undefined, request: Request) {
  if (!limiter) return false;
  try {
    const key = request.headers.get("CF-Connecting-IP") ?? "ukendt";
    return !(await limiter.limit({ key })).success;
  } catch (e) {
    // En fejl i tælleren må ikke koste et lead.
    console.error("rate limiter svarede ikke", e);
    return false;
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const origin = request.headers.get("Origin");
    const cors = corsHeaders(origin);
    const { pathname } = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (pathname === "/api/lead") {
      if (request.method !== "POST") return methodNotAllowed("POST", cors);
      // Browsere sender altid Origin på POST. Mangler den, eller er den
      // fremmed, kommer kaldet ikke fra vores formular.
      if (!origin || !ALLOWED_ORIGINS.includes(origin)) {
        return jsonError("invalid_input", "Ikke tilladt", 403);
      }
      if (await isLimited(env.LEAD_LIMITER, request)) {
        return withHeaders(tooManyRequests(), cors);
      }
      return withHeaders(await handleLead(request, env), cors);
    }

    if (request.method !== "GET") return methodNotAllowed("GET", cors);

    const imageKey = imageKeyFromPath(pathname);
    if (imageKey) return handleImage(imageKey, env);

    const regnr = regnrFromPath(pathname);
    if (!regnr) {
      return withHeaders(
        jsonError("invalid_input", "Mangler registreringsnummer", 400),
        cors,
      );
    }

    if (await isLimited(env.OPSLAG_LIMITER, request)) {
      return withHeaders(tooManyRequests(), cors);
    }
    const response = await handleVehicleLookup(regnr, env);
    return withHeaders(response, cors);
  },
};

function methodNotAllowed(allow: string, cors: Record<string, string>) {
  return withHeaders(jsonError("server_error", `Kun ${allow}`, 405), {
    ...cors,
    Allow: allow,
  });
}

function tooManyRequests(): Response {
  return withHeaders(
    jsonError("unavailable", "For mange forsøg. Prøv igen om et minut.", 429),
    { "Retry-After": "60", "Cache-Control": "no-store" },
  );
}

function jsonError(code: string, message: string, status: number): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

/** Kopiér svaret med ekstra headers. Response-headers er ellers låst. */
function withHeaders(response: Response, extra: Record<string, string>) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
