import { Link } from "react-router-dom";
import { TextPage } from "@/components/TextPage";
import { getPageMeta } from "@/data/seo";
import { TRACKING_ENABLED } from "@/lib/tracking";
import { usePageMeta } from "@/lib/usePageMeta";

// UDKAST. Når VITE_GTM_ID sættes, skal de konkrete cookies fra de tags, der
// ligger i GTM, skrives ind her med navn, formål, udbyder og varighed.
export default function CookiePolicy() {
  usePageMeta(getPageMeta("/cookiepolitik"));

  return (
    <TextPage draft title="Cookiepolitik">
      {TRACKING_ENABLED ? (
        <>
          <h2>Hvad bruger vi cookies til?</h2>
          <ul>
            <li>
              <strong>Nødvendige:</strong> vi gemmer dit cookievalg i din
              browser, så du ikke bliver spurgt hver gang.
            </li>
            <li>
              <strong>Statistik:</strong> viser os, hvordan siden bliver brugt.
              Bruges kun, hvis du siger ja.
            </li>
            <li>
              <strong>Marketing:</strong> måler vores annoncer og gør dem mere
              relevante. Bruges kun, hvis du siger ja.
            </li>
          </ul>
          <p>
            Statistik og marketing styres gennem Google Tag Manager, som først
            hentes, når du har sagt ja.
          </p>
          <h2>Sådan ændrer du dit valg</h2>
          <p>
            Klik på "Cookieindstillinger" nederst på siden. Du kan altid trække
            dit samtykke tilbage.
          </p>
        </>
      ) : (
        <>
          <h2>Vi bruger ikke cookies til statistik eller marketing</h2>
          <p>
            Siden sætter ingen cookies, der følger dig, og derfor bliver du
            heller ikke bedt om samtykke. Begynder vi at bruge dem, spørger vi
            dig først og opdaterer denne side.
          </p>
        </>
      )}
      <p>
        Læs i vores <Link to="/privatlivspolitik">privatlivspolitik</Link>,
        hvordan vi behandler de oplysninger, du sender til os.
      </p>
    </TextPage>
  );
}
