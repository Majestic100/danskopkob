// Titel og beskrivelse pr. side. Bruges to steder:
//   - build/static-pages.ts skriver dem ind i en HTML-fil pr. side
//   - usePageMeta opdaterer dem, når man skifter side i browseren
//
// En ny side skal både have en <Route> i App.tsx og en linje her. Mangler den
// her, svarer serveren 404 på adressen, selvom siden virker i browseren.

export const SITE_URL = "https://minbilpris.dk";

export interface PageMeta {
  path: string;
  title: string;
  description: string;
}

export const PAGES: PageMeta[] = [
  {
    path: "/",
    title: "MinBilPris | Sælg din bil og tjen mere fordi vi eksporterer",
    description:
      "Vi opkøber og eksporterer din brugte bil og betaler dig ofte mere end det danske marked. Gratis afhentning i hele Danmark, uforpligtende tilbud inden for 24 timer.",
  },
  {
    path: "/saelg-din-bil",
    title: "Sælg din bil | MinBilPris",
    description:
      "Indtast din nummerplade og få et gratis, uforpligtende tilbud på din bil inden for 24 timer. Vi henter bilen gratis i hele Danmark.",
  },
  {
    path: "/blog",
    title: "Blog | MinBilPris",
    description:
      "Guides om bilsalg, priser og eksport, så du kan sælge din bil til en bedre pris.",
  },
  {
    path: "/kontakt",
    title: "Kontakt | MinBilPris",
    description: "Ring eller skriv til MinBilPris om salg af din bil.",
  },
  {
    path: "/privatlivspolitik",
    title: "Privatlivspolitik | MinBilPris",
    description:
      "Sådan behandler MinBilPris dine oplysninger, når du beder om et tilbud på din bil.",
  },
  {
    path: "/cookiepolitik",
    title: "Cookiepolitik | MinBilPris",
    description: "Sådan bruger MinBilPris cookies og lignende teknologier.",
  },
];

export function postMeta(slug: string, title: string, description: string): PageMeta {
  return { path: `/blog/${slug}`, title: `${title} | MinBilPris`, description };
}

export function getPageMeta(path: string): PageMeta {
  const page = PAGES.find((p) => p.path === path);
  if (!page) throw new Error(`Siden ${path} mangler i src/data/seo.ts`);
  return page;
}
