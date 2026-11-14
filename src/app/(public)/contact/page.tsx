import { Mail, Clock } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/site/contact-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const settings = await getSettings();
  const email = settings.contactEmail || "support@example.com";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6">
      <header className="mb-8 text-center">
        <h1 className="text-3xl font-black tracking-tight md:text-4xl">Contact Us</h1>
        <p className="mt-2 text-muted-foreground">
          Questions, feedback, or partnership inquiries? We&rsquo;d love to hear from you.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Reach us</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <a href={`mailto:${email}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
              <Mail className="h-4 w-4" /> {email}
            </a>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" /> Replies within 2 business days
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Send a message</CardTitle>
          </CardHeader>
          <CardContent>
            <ContactForm email={email} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
