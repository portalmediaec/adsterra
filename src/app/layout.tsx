import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { GlobalAds } from "@/components/ads/GlobalAds";
import { getSettings } from "@/lib/settings";
import { getPublicSiteUrl } from "@/lib/site-url";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const title = `${s.siteName}${s.tagline ? ` — ${s.tagline}` : ""}`;
  const metadata: Metadata = {
    title: { default: title, template: `%s | ${s.siteName}` },
    description: s.description || s.tagline || "Free web tools and resource guides.",
    metadataBase: new URL(getPublicSiteUrl()),
    openGraph: {
      type: "website",
      siteName: s.siteName,
      title,
      description: s.description || s.tagline || undefined,
    },
    twitter: { card: "summary_large_image" },
    icons: { icon: s.logo || "/logo.svg" },
  };

  // Google Search Console verification is managed from the admin Settings tab.
  if (s.googleVerification && s.googleVerification.trim()) {
    metadata.verification = { google: s.googleVerification.trim() };
  }

  return metadata;
}

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <GlobalAds />
          <Toaster richColors position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
