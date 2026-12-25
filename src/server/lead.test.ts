import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import worker from "../../worker/index";
import {
  MAX_IMAGE_BYTES,
  handleLead,
  imageKeyFromPath,
  toE164,
  type ImageBucket,
  type LeadEnv,
} from "./lead";

const WEBHOOK = "https://hooks.example.test/hemmelig-sti";
const LEAD = {
  leadId: "3f0c8e0a-6a53-4f5e-9a55-0d6a3c1f2b10",
  trin: 1,
  nummerplade: "AB12345",
  navn: "Test Person",
  email: "test@example.com",
  telefon: "12 34 56 78",
};

function request(data: unknown, files: File[] = [], origin?: string): Request {
  const form = new FormData();
  form.set("data", typeof data === "string" ? data : JSON.stringify(data));
  files.forEach((f) => form.append("billeder", f));
  return new Request("https://api.example.test/api/lead", {
    method: "POST",
    body: form,
    headers: origin ? { Origin: origin } : {},
  });
}

function stubWebhook(respond: () => Response | Promise<Response>) {
  const spy = vi.fn(async (_url: string, _init: RequestInit) => respond());
  vi.stubGlobal("fetch", spy);
  return spy;
}

const sentTo = (spy: ReturnType<typeof stubWebhook>) =>
  JSON.parse(String(spy.mock.calls[0][1].body));

function fakeBucket() {
  const store = new Map<string, string>();
  const bucket: ImageBucket = {
    async put(key, _value, options) {
      store.set(key, options.httpMetadata.contentType);
    },
    async get(key) {
      const contentType = store.get(key);
      if (!contentType) return null;
      return { body: new Blob(["x"]).stream(), httpMetadata: { contentType } };
    },
  };
  return { bucket, store };
}

const image = (type = "image/jpeg", size = 10) =>
  new File([new Uint8Array(size)], "bil", { type });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("handleLead", () => {
  it("sender leadet videre og svarer ok", async () => {
    const spy = stubWebhook(() => new Response("ok"));
    const res = await handleLead(
      request({ ...LEAD, bil: { bil_maerke: "VW" }, kilde: { gclid: "abc" } }),
      { LEAD_WEBHOOK_URL: WEBHOOK },
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, billederGemt: 0 });
    expect(spy.mock.calls[0][0]).toBe(WEBHOOK);
    expect(sentTo(spy)).toMatchObject({
      leadId: LEAD.leadId,
      telefon: "+4512345678",
      nummerplade: "AB12345",
      bil_maerke: "VW",
      kilde_gclid: "abc",
      mulig_spam: false,
    });
  });

  it("siger aldrig ok, når webhooken fejler", async () => {
    stubWebhook(() => new Response("nej", { status: 500 }));
    const res = await handleLead(request(LEAD), { LEAD_WEBHOOK_URL: WEBHOOK });
    expect(res.status).toBe(502);
  });

  it("lækker hverken webhook-adresse eller persondata ved netværksfejl", async () => {
    stubWebhook(() => Promise.reject(new Error(`kunne ikke nå ${WEBHOOK}`)));
    const res = await handleLead(request(LEAD), { LEAD_WEBHOOK_URL: WEBHOOK });
    const logs = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(res.status).toBe(502);
    for (const secret of [WEBHOOK, LEAD.navn, LEAD.email]) {
      expect(logs).not.toContain(secret);
      expect(await res.clone().text()).not.toContain(secret);
    }
  });

  it("svarer 503, når webhooken ikke er sat op", async () => {
    const spy = stubWebhook(() => new Response("ok"));
    expect((await handleLead(request(LEAD), {})).status).toBe(503);
    expect(spy).not.toHaveBeenCalled();
  });

  it.each([
    ["ugyldig JSON", "{"],
    ["ugyldig nummerplade", { ...LEAD, nummerplade: "AB1" }],
    ["ugyldig email", { ...LEAD, email: "nej" }],
    ["ugyldig telefon", { ...LEAD, telefon: "123" }],
    ["manglende navn", { ...LEAD, navn: " " }],
    ["fremmed nøgle i bil", { ...LEAD, bil: { navn: "x" } }],
    ["leadId der ikke er et uuid", { ...LEAD, leadId: "../../x" }],
  ])("afviser %s uden at kalde webhooken", async (_navn, data) => {
    const spy = stubWebhook(() => new Response("ok"));
    const res = await handleLead(request(data), { LEAD_WEBHOOK_URL: WEBHOOK });
    expect(res.status).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });

  it("mærker mulig spam i stedet for at smide leadet væk", async () => {
    const spy = stubWebhook(() => new Response("ok"));
    await handleLead(request({ ...LEAD, hjemmeside: "http://spam" }), {
      LEAD_WEBHOOK_URL: WEBHOOK,
    });
    expect(sentTo(spy).mulig_spam).toBe(true);
  });

  it("gemmer gyldige billeder og melder, hvor mange der gik tabt", async () => {
    const spy = stubWebhook(() => new Response("ok"));
    const { bucket, store } = fakeBucket();
    const env: LeadEnv = { LEAD_WEBHOOK_URL: WEBHOOK, BILLEDER: bucket };
    const res = await handleLead(
      request({ ...LEAD, trin: 2 }, [
        image(),
        image("image/svg+xml"),
        image("image/png", MAX_IMAGE_BYTES + 1),
      ]),
      env,
    );
    expect(await res.json()).toEqual({ ok: true, billederGemt: 1 });
    expect(store.size).toBe(1);
    const payload = sentTo(spy);
    expect(payload.billeder_mistet).toBe(2);
    const key = imageKeyFromPath(new URL(payload.billeder).pathname);
    expect(key).toBe([...store.keys()][0]);
  });

  it("leverer leadet, selvom billedlageret ikke er sat op", async () => {
    const spy = stubWebhook(() => new Response("ok"));
    const res = await handleLead(request(LEAD, [image()]), {
      LEAD_WEBHOOK_URL: WEBHOOK,
    });
    expect(await res.json()).toEqual({ ok: true, billederGemt: 0 });
    expect(sentTo(spy).billeder_mistet).toBe(1);
  });
});

describe("toE164", () => {
  it.each(["12345678", "+45 12 34 56 78", "004512345678"])("normaliserer %s", (n) => {
    expect(toE164(n)).toBe("+4512345678");
  });
});

describe("imageKeyFromPath", () => {
  it("afviser stier uden for billedmappen", () => {
    expect(imageKeyFromPath("/api/billede/../hemmeligt.jpg")).toBeNull();
    expect(imageKeyFromPath("/api/vehicle/AB12345")).toBeNull();
  });
});

describe("worker", () => {
  const SITE = "https://minbilpris.dk";
  const limiter = (success: boolean) => ({ limit: async () => ({ success }) });

  it("tager kun imod leads fra vores egne domæner", async () => {
    const spy = stubWebhook(() => new Response("ok"));
    const env = { LEAD_WEBHOOK_URL: WEBHOOK };
    expect((await worker.fetch(request(LEAD), env)).status).toBe(403);
    expect((await worker.fetch(request(LEAD, [], "https://ond.test"), env)).status).toBe(403);
    expect(spy).not.toHaveBeenCalled();

    const ok = await worker.fetch(request(LEAD, [], SITE), env);
    expect(ok.status).toBe(200);
    expect(ok.headers.get("Access-Control-Allow-Origin")).toBe(SITE);
  });

  it("begrænser leads og opslag pr. besøgende", async () => {
    const spy = stubWebhook(() => new Response("ok"));
    const env = {
      LEAD_WEBHOOK_URL: WEBHOOK,
      MOTORAPI_TOKEN: "limiter-test",
      LEAD_LIMITER: limiter(false),
      OPSLAG_LIMITER: limiter(false),
    };
    expect((await worker.fetch(request(LEAD, [], SITE), env)).status).toBe(429);
    const opslag = new Request("https://api.example.test/api/vehicle/AB12345");
    expect((await worker.fetch(opslag, env)).status).toBe(429);
    expect(spy).not.toHaveBeenCalled();
  });

  it("lader leadet passere, hvis tælleren selv fejler", async () => {
    stubWebhook(() => new Response("ok"));
    const env = {
      LEAD_WEBHOOK_URL: WEBHOOK,
      LEAD_LIMITER: { limit: () => Promise.reject(new Error("nede")) },
    };
    expect((await worker.fetch(request(LEAD, [], SITE), env)).status).toBe(200);
  });
});
