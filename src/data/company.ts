// Firmaoplysninger ét sted. Header, footer, kontaktside, salgsformular og de
// juridiske sider læser alle herfra.
//
// null betyder "ikke oplyst endnu". Feltet skjules i footeren, vises som en
// tydelig mangel i de juridiske udkast, og buildet skriver en advarsel om det.
// Gæt aldrig en værdi: loven kræver, at oplysningerne er rigtige.

interface Company {
  brand: string;
  legalName: string | null;
  cvr: string | null;
  address: string | null;
  phone: { display: string; href: string };
  email: string;
  hours: string;
  /** Hvor længe leads gemmes, fx "12 måneder". Bruges i privatlivspolitikken. */
  leadRetention: string | null;
  /** Navnet på systemet, leads lander i, fx et CRM. */
  leadSystem: string | null;
  social: { facebook: string | null; instagram: string | null; linkedin: string | null };
}

export const COMPANY: Company = {
  brand: "MinBilPris",
  legalName: null,
  cvr: null,
  address: null,
  // Skal bekræftes af ejerne før lancering.
  phone: { display: "70 60 50 40", href: "tel:+4570605040" },
  email: "kontakt@minbilpris.dk",
  hours: "Hverdage 8–20 · weekend 10–16",
  // Skal passe med sletning i GHL og sletteregel på billed-bucket'en.
  leadRetention: "op til 24 måneder efter vores seneste kontakt",
  leadSystem: "HighLevel (GHL)",
  social: { facebook: null, instagram: null, linkedin: null },
};

/** Det, der mangler, før siden må gå offentligt live. */
export function missingCompanyInfo(c: Company = COMPANY): string[] {
  return [
    !c.legalName && "juridisk firmanavn",
    !c.cvr && "CVR-nummer",
    !c.address && "adresse",
    !c.leadRetention && "hvor længe leads gemmes",
    !c.leadSystem && "hvilket system leads lander i",
  ].filter((x): x is string => Boolean(x));
}
