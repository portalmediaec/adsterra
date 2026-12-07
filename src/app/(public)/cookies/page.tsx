import { LegalPage } from "@/components/site/legal-page";

export const metadata = { title: "Cookie Policy" };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy" updated="November 1, 2025">
      <p>
        This Cookie Policy explains how this website uses cookies and similar technologies. Cookies
        are small text files stored on your device when you visit a website.
      </p>

      <h2>Types of Cookies We Use</h2>
      <ul>
        <li>
          <strong>Essential cookies:</strong> Required for the website to function correctly. They
          cannot be disabled.
        </li>
        <li>
          <strong>Preference cookies:</strong> Remember your choices, such as light or dark mode.
        </li>
        <li>
          <strong>Analytics cookies:</strong> Help us understand how visitors use the site so we can
          improve it.
        </li>
        <li>
          <strong>Advertising cookies:</strong> Used by us and our advertising partners to deliver
          relevant ads and measure their performance.
        </li>
      </ul>

      <h2>Third-Party Advertising Cookies</h2>
      <p>
        We partner with third-party ad networks, which may set cookies to display and measure
        advertisements. These networks may use cookies to build a profile of your interests and show
        you relevant ads on other sites. You can opt out of personalized advertising through:
      </p>
      <ul>
        <li>
          <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">
            Digital Advertising Alliance opt-out
          </a>
        </li>
        <li>
          <a href="https://www.youronlinechoices.eu/" target="_blank" rel="noopener noreferrer">
            European Interactive Digital Advertising Alliance
          </a>
        </li>
        <li>
          <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
            Google Ads settings
          </a>
        </li>
      </ul>

      <h2>Managing Cookies</h2>
      <p>
        You can control or delete cookies through your browser settings. Note that disabling cookies
        may affect site functionality and prevent you from seeing personalized content.
      </p>

      <h2>Updates</h2>
      <p>
        We may update this Cookie Policy from time to time. Changes are effective when posted here.
      </p>
    </LegalPage>
  );
}
