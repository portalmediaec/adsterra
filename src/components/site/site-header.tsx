"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ThemeToggle } from "./theme-toggle";
import { SearchDialog } from "./search-dialog";
import type { SiteSettings } from "@/lib/settings";

interface SiteHeaderProps {
  settings: SiteSettings;
}

const NAV = [
  { label: "Home", href: "/" },
  { label: "Tools", href: "/tools" },
  { label: "Books", href: "/books" },
  { label: "Jobs", href: "/jobs" },
  { label: "Blog", href: "/#blog" },
];

export function SiteHeader({ settings }: SiteHeaderProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold">
          {settings.logo ? (            <img src={settings.logo} alt={settings.siteName} className="h-8 w-8 object-contain" />
          ) : (
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-black text-primary-foreground">
              {settings.siteName.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="hidden text-lg tracking-tight sm:inline">{settings.siteName}</span>
        </Link>

        <nav className="ml-4 hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:block">
            <SearchDialog />
          </div>
          <ThemeToggle />
          <Button asChild variant="ghost" size="icon" aria-label="Admin panel">
            <Link href="/admin">
              <Shield className="h-5 w-5" />
            </Link>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80">
              <SheetHeader>
                <SheetTitle>{settings.siteName}</SheetTitle>
              </SheetHeader>
              <div className="flex flex-col gap-2 px-4">
                <div className="md:hidden">
                  <SearchDialog />
                </div>
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
                  >
                    {n.label}
                  </Link>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
