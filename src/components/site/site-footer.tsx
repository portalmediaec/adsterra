import Link from "next/link";
import { Facebook, Twitter } from "lucide-react";
import { PinterestIcon } from "./icons";
import type { SiteSettings } from "@/lib/settings";

interface SiteFooterProps {
  settings: SiteSettings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const year = new Date().getFullYear();
  const legal: { label: string; href: string }[] = [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms of Service", href: "/terms" },
    { label: "Cookie Policy", href: "/cookies" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <footer className="mt-auto border-t border-border/60 bg-muted/30">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3 md:px-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-black text-primary-foreground">
              {settings.siteName.charAt(0).toUpperCase()}
            </span>
            {settings.siteName}
          </div>
          {settings.tagline && (
            <p className="text-sm text-muted-foreground">{settings.tagline}</p>
          )}
        </div>

        <nav aria-label="Legal" className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Legal
          </h3>
          <ul className="space-y-1">
            {legal.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Connect
          </h3>
          <div className="flex gap-3">
            {settings.facebook && (
              <a
                href={settings.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Facebook className="h-5 w-5" />
              </a>
            )}
            {settings.xUrl && (
              <a
                href={settings.xUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (Twitter)"
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Twitter className="h-5 w-5" />
              </a>
            )}
            {settings.pinterest && (
              <a
                href={settings.pinterest}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Pinterest"
                className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <PinterestIcon className="h-5 w-5" />
              </a>
            )}
          </div>
          {settings.contactEmail && (
            <a
              href={`mailto:${settings.contactEmail}`}
              className="block text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {settings.contactEmail}
            </a>
          )}
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground md:flex-row md:px-6">
          <p>
            © {year} {settings.siteName}. All rights reserved.
          </p>
          <p>
            <Link href="/jobs" className="transition-colors hover:text-foreground">
              Remote AI Jobs
            </Link>
            <span className="mx-2">·</span>
            Built with Next.js · Monetized with ad-supported free tools.
          </p>
        </div>
      </div>
    </footer>
  );
}
