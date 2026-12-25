import { Link } from "react-router-dom";
import { ArrowRight, Clock, Mail, Phone } from "lucide-react";
import { COMPANY } from "@/data/company";
import { getPageMeta } from "@/data/seo";
import { usePageMeta } from "@/lib/usePageMeta";

export default function Contact() {
  usePageMeta(getPageMeta("/kontakt"));

  return (
    <div className="bg-offwhite">
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Kontakt os
        </h1>
        <p className="mt-3 text-lg text-ink/60">
          Ring eller skriv, hvis du har spørgsmål om salg af din bil.
        </p>

        <div className="mt-8 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-black/5 sm:p-8">
          <a
            href={COMPANY.phone.href}
            className="flex items-center gap-3 text-2xl font-extrabold tracking-tight text-ink transition-colors hover:text-brand"
          >
            <Phone className="h-6 w-6 text-brand" /> {COMPANY.phone.display}
          </a>
          <p className="mt-2 flex items-center gap-3 text-sm text-ink/60">
            <Clock className="ml-1 h-4 w-4 text-ink/40" /> {COMPANY.hours}
          </p>
          <a
            href={`mailto:${COMPANY.email}`}
            className="mt-6 flex items-center gap-3 font-semibold text-ink transition-colors hover:text-brand"
          >
            <Mail className="ml-0.5 h-5 w-5 text-brand" /> {COMPANY.email}
          </a>

          {COMPANY.legalName && COMPANY.cvr && COMPANY.address && (
            <p className="mt-6 border-t border-black/5 pt-6 text-sm leading-relaxed text-ink/70">
              {COMPANY.legalName}
              <br />
              {COMPANY.address}
              <br />
              CVR {COMPANY.cvr}
            </p>
          )}
        </div>

        <div className="mt-6 rounded-3xl bg-ink p-6 text-white sm:p-8">
          <h2 className="text-xl font-extrabold">Vil du have et tilbud?</h2>
          <p className="mt-1.5 text-white/65">
            Indtast din nummerplade og få et uforpligtende tilbud inden for 24
            timer.
          </p>
          <Link
            to="/saelg-din-bil"
            className="btn-cta mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3.5 font-bold text-white"
          >
            Få mit tilbud <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          </Link>
        </div>
      </section>
    </div>
  );
}
