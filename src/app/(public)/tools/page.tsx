import type { Metadata } from "next";
import { getPublishedTools } from "@/lib/tools";
import { ToolsGrid } from "@/components/site/tool-card";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Free Online Tools",
  description:
    "Browse all free browser tools: QR code generator, QR code reader and more. Fast, private and no signup required.",
  alternates: { canonical: "/tools" },
  openGraph: {
    type: "website",
    title: "Free Online Tools",
    description:
      "Browse all free browser tools: QR code generator, QR code reader and more. Fast, private and no signup required.",
    url: "/tools",
  },
};

export default async function ToolsIndexPage() {
  const tools = await getPublishedTools();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="text-balance text-3xl font-black tracking-tight md:text-4xl">
          Free Online Tools
        </h1>
        <p className="mt-3 text-pretty text-muted-foreground">
          Fast, private utilities that run entirely in your browser. No signup, no uploads — pick a
          tool and go.
        </p>
      </header>

      <div className="mt-10">
        <ToolsGrid tools={tools} className="sm:grid-cols-2 lg:grid-cols-3" />
      </div>

      <p className="mx-auto mt-10 max-w-2xl text-center text-sm text-muted-foreground">
        Every tool is 100% free and works on desktop and mobile. Bookmark this page — new utilities
        are added regularly.
      </p>
    </div>
  );
}
