import { Link } from "react-router-dom";
import { Oplysning, TextPage } from "@/components/TextPage";
import { COMPANY } from "@/data/company";
import { getPageMeta } from "@/data/seo";
import { TRACKING_ENABLED } from "@/lib/tracking";
import { usePageMeta } from "@/lib/usePageMeta";

// UDKAST. Beskriver, hvad koden faktisk gør. Ændres formularen, leadsystemet
// eller hostingen, skal teksten følge med. Fjern `draft`, når den er godkendt.
export default function PrivacyPolicy() {
  usePageMeta(getPageMeta("/privatlivspolitik"));

  return (
    <TextPage
      draft
      title="Privatlivspolitik"
      intro="Sådan behandler vi dine oplysninger, når du beder om et tilbud på din bil."
    >
      <h2>Hvem er ansvarlig for dine oplysninger?</h2>
      <p>
        <Oplysning value={COMPANY.legalName} label="Juridisk firmanavn" />
        <br />
        CVR <Oplysning value={COMPANY.cvr} label="CVR-nummer" />
        <br />
        <Oplysning value={COMPANY.address} label="Adresse" />
        <br />
        <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a> ·{" "}
        <a href={COMPANY.phone.href}>{COMPANY.phone.display}</a>
      </p>

      <h2>Hvilke oplysninger behandler vi?</h2>
      <ul>
        <li>Navn, e-mail og telefonnummer.</li>
        <li>
          Bilens nummerplade og de oplysninger, der hører til den, fx mærke,
          model, årgang, stelnummer og syn. Dem henter vi hos MotorAPI, når du
          taster nummerpladen.
        </li>
        <li>
          Det, du selv vælger at tilføje: kilometertal, bilens stand, billeder,
          forventet pris, og hvornår du vil sælge.
        </li>
        <li>
          Hvilken side du landede på, og hvilken annonce du kom fra, hvis
          adressen indeholder den oplysning.
        </li>
        <li>
          Din IP-adresse, som bruges til at levere siden og begrænse misbrug.
        </li>
      </ul>
      <p>
        Vi modtager dine kontaktoplysninger, når du trykker "Fortsæt" i
        formularens første trin, også selvom du ikke udfylder andet trin.
      </p>

      <h2>Hvad bruger vi dem til?</h2>
      <p>
        Vi bruger oplysningerne til at vurdere din bil, kontakte dig og give dig
        et tilbud. Det sker, fordi du selv har bedt om det
        (databeskyttelsesforordningens artikel 6, stk. 1, litra b). Beskyttelse
        mod misbrug og måling af, hvor henvendelser kommer fra, sker på grundlag
        af vores legitime interesse i at drive siden sikkert og effektivt
        (artikel 6, stk. 1, litra f).
      </p>
      <p>
        Du bestemmer selv, om du vil give os oplysningerne. Uden nummerplade og
        kontaktoplysninger kan vi ikke give dig et tilbud.
      </p>

      <h2>Hvem deler vi dem med?</h2>
      <ul>
        <li>
          <Oplysning value={COMPANY.leadSystem} label="Navn på leadsystem" />, hvor
          vi gemmer og følger op på henvendelser.
        </li>
        <li>
          Cloudflare, som modtager formularen og opbevarer de billeder, du
          sender.
        </li>
        <li>GitHub, som leverer selve hjemmesiden.</li>
        <li>
          MotorAPI, som kun får nummerpladen og ikke dine kontaktoplysninger.
        </li>
      </ul>
      <p>
        Nogle af leverandørerne kan behandle oplysninger uden for EU, herunder i
        USA. Det sker kun, når der er et gyldigt overførselsgrundlag. Skriv til
        os, hvis du vil vide mere om det.
      </p>

      <h2>Hvor længe gemmer vi dem?</h2>
      <p>
        Vi gemmer din henvendelse og dine billeder i{" "}
        <Oplysning value={COMPANY.leadRetention} label="Opbevaringsperiode" />.
        Sælger du bilen til os, gemmer vi handlens bilag, så længe
        bogføringsloven kræver det.
      </p>

      <h2>Dine rettigheder</h2>
      <p>
        Du har ret til at få indsigt i dine oplysninger og til at få dem rettet
        eller slettet. Du kan også gøre indsigelse, bede om begrænset behandling
        og få dine oplysninger udleveret i et almindeligt format. Skriv til{" "}
        <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>.
      </p>
      <p>
        Er du utilfreds med, hvordan vi behandler dine oplysninger, kan du klage
        til Datatilsynet på{" "}
        <a href="https://www.datatilsynet.dk" target="_blank" rel="noopener noreferrer">
          datatilsynet.dk
        </a>
        .
      </p>

      {TRACKING_ENABLED && (
        <>
          <h2>Cookies</h2>
          <p>
            Vi bruger kun statistik- og marketingcookies, hvis du siger ja. Læs
            mere i vores <Link to="/cookiepolitik">cookiepolitik</Link>.
          </p>
        </>
      )}
    </TextPage>
  );
}
