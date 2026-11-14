import { LegalPage } from "@/components/site/legal-page";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Privacy Policy", robots: { index: true } };

export default async function PrivacyPage() {
  const settings = await getSettings();
  const name = settings.siteName;
  return (
    <LegalPage title="Privacy Policy" updated="November 1, 2025">
      <p>
        This Privacy Policy explains how {name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;)
        collects, uses, and protects information when you visit our website. By using {name}, you agree
        to the practices described below.
      </p>

      <h2>Information We Collect</h2>
      <p>
        We collect minimal information necessary to operate the site. This may include anonymous usage
        data such as your IP address, browser type, pages visited, and referring URLs. We do not
        knowingly collect personal information unless you voluntarily provide it (for example, by
        contacting us by email).
      </p>

      <h2>Cookies and Tracking Technologies</h2>
      <p>
        We and our third-party advertising partners use cookies, web beacons, and similar technologies
        to recognize your browser, measure traffic, and deliver relevant advertisements. Third-party
        vendors, including ad networks such as Adsterra, may use these technologies to serve ads based
        on your prior visits to our site and other sites.
      </p>
      <p>
        You can control cookies through your browser settings. Disabling cookies may affect site
        functionality.
      </p>

      <h2>Third-Party Advertising</h2>
      <p>
        We display advertisements provided by third-party ad networks. These networks may use
        cookies or similar technologies to serve ads and measure their effectiveness. Their use of
        collected data is governed by their respective privacy policies, over which we have no
        control.
      </p>

      <h2>How We Use Information</h2>
      <ul>
        <li>To operate, maintain, and improve our website and tools.</li>
        <li>To analyze usage trends and measure the performance of content.</li>
        <li>To display relevant advertising and monetize our free services.</li>
        <li>To respond to your inquiries and provide support.</li>
      </ul>

      <h2>Data Retention</h2>
      <p>
        We retain usage logs and analytics data only as long as necessary for the purposes described
        above or as required by law.
      </p>

      <h2>Your Rights</h2>
      <p>
        Depending on your jurisdiction (e.g., the EU/EEA, UK, or California), you may have rights to
        access, correct, or delete your personal data, and to object to or restrict certain
        processing. To exercise these rights, contact us using the email below.
      </p>

      <h2>Children&rsquo;s Privacy</h2>
      <p>
        Our website is not directed to children under 13 (or the minimum age required in your
        jurisdiction). We do not knowingly collect personal data from children.
      </p>

      <h2>Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. Changes are effective when posted on this
        page with a revised date.
      </p>
    </LegalPage>
  );
}
