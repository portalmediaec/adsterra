import { LegalPage } from "@/components/site/legal-page";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Terms of Service" };

export default async function TermsPage() {
  const settings = await getSettings();
  const name = settings.siteName;
  return (
    <LegalPage title="Terms of Service" updated="November 1, 2025">
      <p>
        These Terms of Service (&ldquo;Terms&rdquo;) govern your access to and use of {name} (the
        &ldquo;Service&rdquo;). By using the Service, you agree to be bound by these Terms.
      </p>

      <h2>Use of the Service</h2>
      <p>
        You may use the Service for lawful purposes only. You agree not to misuse the tools, attempt to
        disrupt the Service, or access it through automated means in a way that sends more requests
        than a human could reasonably make.
      </p>

      <h2>Content</h2>
      <p>
        Articles and resources published on {name} are provided for general informational purposes
        only and do not constitute professional advice. We make no warranties about the accuracy or
        completeness of the content.
      </p>

      <h2>Tools</h2>
      <p>
        The free tools provided on this site process your input in your browser. We do not store the
        data you enter unless you explicitly submit it to us. Tool availability and features may
        change without notice.
      </p>

      <h2>Third-Party Links and Advertisements</h2>
      <p>
        The Service may contain links to third-party websites and display third-party advertisements.
        We are not responsible for the content, policies, or practices of third parties. Clicking on
        advertisements or outbound links is at your own risk.
      </p>

      <h2>Intellectual Property</h2>
      <p>
        All original content on {name}, including text, graphics, and software, is owned by us or our
        licensors and is protected by intellectual property laws. You may not reproduce, distribute, or
        create derivative works without permission.
      </p>

      <h2>Disclaimer of Warranties</h2>
      <p>
        The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties
        of any kind, whether express or implied. We do not warrant that the Service will be
        uninterrupted, error-free, or secure.
      </p>

      <h2>Limitation of Liability</h2>
      <p>
        To the maximum extent permitted by law, we shall not be liable for any indirect, incidental,
        special, or consequential damages arising from your use of, or inability to use, the Service.
      </p>

      <h2>Changes to These Terms</h2>
      <p>
        We may revise these Terms at any time. Continued use of the Service after changes constitutes
        acceptance of the updated Terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these Terms can be directed to {settings.contactEmail || "support@example.com"}.
      </p>
    </LegalPage>
  );
}
