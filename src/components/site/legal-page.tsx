import { getSettings } from "@/lib/settings";

export async function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  const settings = await getSettings();
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-6">
      <header className="mb-8 border-b border-border/60 pb-6">
        <h1 className="text-3xl font-black tracking-tight md:text-4xl">{title}</h1>
        {updated && (
          <p className="mt-2 text-sm text-muted-foreground">Last updated: {updated}</p>
        )}
      </header>
      <div className="prose prose-lg max-w-none dark:prose-invert">{children}</div>
      <footer className="mt-10 border-t border-border/60 pt-6 text-sm text-muted-foreground">
        If you have questions about this policy, contact us at{" "}
        <a href={`mailto:${settings.contactEmail || "support@example.com"}`}>
          {settings.contactEmail || "support@example.com"}
        </a>
        .
      </footer>
    </div>
  );
}
