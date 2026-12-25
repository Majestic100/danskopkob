import { Link } from "react-router-dom";
import { DanishFlag } from "@/components/icons";
import { Phone, Mail, Facebook, Instagram, Linkedin } from "lucide-react";
import { COMPANY } from "@/data/company";
import { TRACKING_ENABLED } from "@/lib/tracking";

const BASE = import.meta.env.BASE_URL;

// Et ikon vises først, når adressen er sat i src/data/company.ts.
const SOCIAL = [
  { label: "Facebook", href: COMPANY.social.facebook, Icon: Facebook },
  { label: "Instagram", href: COMPANY.social.instagram, Icon: Instagram },
  { label: "LinkedIn", href: COMPANY.social.linkedin, Icon: Linkedin },
].filter((s) => s.href !== null);

export function Footer({ onCookies }: { onCookies: () => void }) {
  return (
    <footer className="bg-ink text-white border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-10">

          {/* Logo + kontakt */}
          <div className="lg:col-span-2">
            {/* SWAP: rigtigt logo */}
            <span className="text-2xl font-extrabold tracking-tight">MinBil<span className="text-brand">Pris</span></span>
            <p className="mt-4 text-white/60 text-sm max-w-xs">Vi opkøber og eksporterer brugte biler i hele Danmark og betaler ofte mere end det danske marked.</p>

            <div className="mt-6 space-y-2 text-sm">
              <p className="text-white/50 uppercase tracking-wider text-xs font-semibold mb-2">Kundeservice</p>
              <a href={COMPANY.phone.href} className="flex items-center gap-2 text-white/80 hover:text-white transition-colors">
                <Phone className="w-4 h-4" />
                {COMPANY.phone.display}
              </a>
              <a href={`mailto:${COMPANY.email}`} className="flex items-center gap-2 text-white/80 hover:text-white transition-colors">
                <Mail className="w-4 h-4" />
                {COMPANY.email}
              </a>
            </div>

            {SOCIAL.length > 0 && (
              <div className="mt-6 flex items-center gap-3">
                {SOCIAL.map(({ label, href, Icon }) => (
                  <a key={label} href={href!} target="_blank" rel="noopener noreferrer" aria-label={label} className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Link-kolonner */}
          <div>
            <p className="text-white/50 uppercase tracking-wider text-xs font-semibold mb-4">Sælg din bil</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/saelg-din-bil" className="hover:text-white transition-colors">Udfyld salgsformular</Link></li>
              <li><Link to="/saelg-din-bil" className="hover:text-white transition-colors">Personbil</Link></li>
              <li><Link to="/saelg-din-bil" className="hover:text-white transition-colors">Varebil</Link></li>
              <li><a href={`${BASE}#anmeldelser`} className="hover:text-white transition-colors">Anmeldelser</a></li>
            </ul>
          </div>
          <div>
            <p className="text-white/50 uppercase tracking-wider text-xs font-semibold mb-4">Virksomhed</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/blog" className="hover:text-white transition-colors">Blog</Link></li>
              <li><Link to="/kontakt" className="hover:text-white transition-colors">Kontakt</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-white/50 uppercase tracking-wider text-xs font-semibold mb-4">Juridisk</p>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/privatlivspolitik" className="hover:text-white transition-colors">Privatlivspolitik</Link></li>
              <li><Link to="/cookiepolitik" className="hover:text-white transition-colors">Cookiepolitik</Link></li>
              {TRACKING_ENABLED && (
                <li><button type="button" onClick={onCookies} className="hover:text-white transition-colors">Cookieindstillinger</button></li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center text-sm text-white/50 sm:text-left">
            <p>© 2026 MinBilPris. Alle rettigheder forbeholdes.</p>
            {COMPANY.legalName && COMPANY.cvr && COMPANY.address && (
              <p className="mt-1">{COMPANY.legalName} · CVR {COMPANY.cvr} · {COMPANY.address}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <DanishFlag className="w-6 h-4 rounded-sm" />
            <span className="text-sm text-white/50">Dansk virksomhed</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
