import type { ReactNode } from "react";

/** Fælles ramme for tekstsider: kontakt, privatlivspolitik og cookiepolitik. */
export function TextPage({
  title,
  intro,
  draft = false,
  children,
}: {
  title: string;
  intro?: string;
  /** Viser en tydelig besked om, at teksten ikke er godkendt endnu. */
  draft?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="bg-offwhite">
      <section className="border-b border-black/5 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {title}
          </h1>
          {intro && <p className="mt-3 text-lg text-ink/60">{intro}</p>}
        </div>
      </section>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {draft && (
          <p className="mb-8 rounded-2xl border border-brand/30 bg-brand/5 px-5 py-4 text-sm font-semibold text-ink">
            Udkast. Teksten skal gennemgås og godkendes, før siden går live.
          </p>
        )}
        <div className="blog-prose">{children}</div>
      </div>
    </div>
  );
}

/** En oplysning fra company.ts, eller en synlig markering af at den mangler. */
export function Oplysning({ value, label }: { value: string | null; label: string }) {
  if (value) return <>{value}</>;
  return (
    <mark className="rounded bg-yellow-200 px-1 font-semibold text-ink">
      [{label} mangler]
    </mark>
  );
}
