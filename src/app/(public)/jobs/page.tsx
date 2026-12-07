import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  Banknote,
  Bot,
  BriefcaseBusiness,
  ChevronRight,
  Clock,
  Globe2,
  GraduationCap,
  Laptop,
  Stethoscope,
  Scale,
  Languages,
  Calculator,
  PenLine,
  Cpu,
} from "lucide-react";
import { getSettings, getJobsReferralUrl } from "@/lib/settings";
import { getPublicSiteUrl } from "@/lib/site-url";
import { AdUnit } from "@/components/ads/AdUnit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const revalidate = 60;

const SITE_URL = getPublicSiteUrl();

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Remote AI Jobs — Get Paid to Train AI Models",
    description:
      "Work from anywhere training and evaluating frontier AI models. Flexible hours, weekly payouts and openings for engineers, doctors, lawyers, linguists and more. Apply free.",
    alternates: { canonical: "/jobs" },
    openGraph: {
      type: "website",
      title: "Remote AI Jobs — Get Paid to Train AI Models",
      description:
        "Flexible remote work for experts of every field. Take a 20–40 minute AI interview, get certified and start earning.",
      url: "/jobs",
    },
    twitter: { card: "summary", title: "Remote AI Jobs — Get Paid to Train AI Models" },
  };
}

const STEPS = [
  {
    title: "Browse open roles",
    body: "Explore the live job board and pick a role that matches your skills — from AI training to engineering, medicine, law and more.",
  },
  {
    title: "Take the AI interview",
    body: "A 20–40 minute adaptive interview verifies your real skills. Some roles add a short follow-up skills assessment.",
  },
  {
    title: "Get certified",
    body: "Pass the certification and your profile becomes visible to hiring projects instantly — no résumé screening queues.",
  },
  {
    title: "Work remotely",
    body: "Start on real projects for frontier AI labs. Choose flexible hours that fit around your studies, job or family.",
  },
  {
    title: "Get paid",
    body: "Approved hours are tracked on the 4th and 19th of every month and payouts are processed by the 6th and 21st to your bank account.",
  },
];

const FIELDS = [
  { icon: Bot, label: "AI Trainers & Subject Experts" },
  { icon: Laptop, label: "Software Engineers & Developers" },
  { icon: Calculator, label: "Mathematics & Statistics" },
  { icon: Stethoscope, label: "Medicine & Healthcare" },
  { icon: Scale, label: "Law & Legal Experts" },
  { icon: Languages, label: "Languages & Linguistics" },
  { icon: Banknote, label: "Finance & Business" },
  { icon: Cpu, label: "Robotics & Engineering" },
  { icon: PenLine, label: "Writers, Editors & Translators" },
  { icon: GraduationCap, label: "Researchers & Academics" },
];

const HIGHLIGHTS = [
  {
    icon: Globe2,
    title: "Work from anywhere",
    body: "100% remote roles available across most countries, with interviews adapted to each project.",
  },
  {
    icon: Clock,
    title: "Flexible hours",
    body: "Part-time friendly. Approve the hours you actually work — ideal alongside studies or another job.",
  },
  {
    icon: BadgeCheck,
    title: "Transparent payouts",
    body: "Approved hours are published twice a month and payments are processed by the 6th and 21st, straight to your bank.",
  },
];

const FAQ = [
  {
    q: "What is micro1 and what kind of work is this?",
    a: "micro1 is an AI data lab that works with frontier AI labs. Experts hired through the platform help train and evaluate AI models: writing expert content, reviewing model answers, building training scenarios and testing real-world performance. All the work is remote.",
  },
  {
    q: "How long does the interview take and is it really an AI?",
    a: "The AI interview takes 20–40 minutes depending on the skills required for the role. It adapts to your answers, and some roles may include a brief follow-up skills assessment. You can take it from home, at any hour.",
  },
  {
    q: "Is it free to apply? Who can apply?",
    a: "Yes — applying is completely free. Anyone from any country where micro1 operates can apply: students, professionals, freelancers and full-time workers looking for a flexible side income.",
  },
  {
    q: "When and how do I get paid?",
    a: "Approved hours are updated on the 4th and 19th of each month, and payouts are processed by the 6th and 21st of each month directly to your bank account. Payment details are managed inside the portal.",
  },
  {
    q: "Do I need to pay anything or buy a course?",
    a: "Never. The platform, the certification and the interview are free. If any site asks you for money to apply, it is not the official process.",
  },
];

export default async function JobsPage() {
  const [referralUrl, settings] = await Promise.all([getJobsReferralUrl(), getSettings()]);

  const siteName = settings.siteName || "ToolHub";

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Remote AI Jobs", item: `${SITE_URL}/jobs` },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Hero */}
      <section className="border-b border-border/60 bg-gradient-to-b from-muted/40 to-background">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-4">
              <Globe2 className="mr-1 h-3 w-3" /> Remote · Worldwide · Free to apply
            </Badge>
            <h1 className="text-balance text-4xl font-black tracking-tight md:text-5xl">
              Remote AI Jobs — Get Paid to Train AI Models
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-pretty text-lg text-muted-foreground">
              Tech companies building frontier AI hire experts of every field to train and evaluate
              their models. Work from home, choose your hours and get paid directly to your bank.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <a href={referralUrl} target="_blank" rel="noopener noreferrer sponsored">
                  <BriefcaseBusiness className="mr-2 h-4 w-4" /> Browse open roles
                </a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="#how-it-works">
                  How it works <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {siteName} may earn a referral bonus when you apply through this page — at no cost to
              you.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <AdUnit slotKey="header" className="mb-10" />
      </div>

      {/* How it works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 pb-4 md:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">How it works</h2>
          <p className="mt-2 text-muted-foreground">
            From application to your first payout in five steps.
          </p>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <li
              key={s.title}
              className="rounded-xl border border-border/60 bg-card p-5 transition-shadow hover:shadow-md"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-sm font-black text-primary">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-3 font-semibold leading-snug">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Fields */}
      <section className="mx-auto max-w-7xl px-4 py-12 md:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Open to every field</h2>
          <p className="mt-2 text-muted-foreground">
            AI labs need human experts from far beyond tech — your profession may be exactly what a
            model needs.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {FIELDS.map((f) => (
            <div
              key={f.label}
              className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/30 px-4 py-3 transition-colors hover:bg-accent"
            >
              <f.icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
              <span className="text-sm font-medium">{f.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Button asChild size="lg">
            <a href={referralUrl} target="_blank" rel="noopener noreferrer sponsored">
              <BriefcaseBusiness className="mr-2 h-4 w-4" /> See all open positions
            </a>
          </Button>
        </div>
      </section>

      {/* Highlights */}
      <section className="border-y border-border/60 bg-muted/20">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:grid-cols-3 md:px-6">
          {HIGHLIGHTS.map((h) => (
            <div key={h.title} className="rounded-xl border border-border/60 bg-card p-6">
              <h3 className="flex items-center gap-2 font-semibold">
                <h.icon className="h-5 w-5 text-primary" aria-hidden /> {h.title}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{h.body}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <AdUnit slotKey="in-article" className="mb-10" />
      </div>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-16 md:px-6">
        <h2 className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">
          Frequently asked questions
        </h2>
        <Accordion type="single" collapsible className="w-full">
          {FAQ.map((f, i) => (
            <AccordionItem key={f.q} value={`faq-${i}`}>
              <AccordionTrigger className="text-left font-semibold">{f.q}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <div className="mt-8 rounded-xl border border-border/60 bg-muted/30 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Ready to start? The interview takes about half an hour and you can apply today.
          </p>
          <Button asChild size="lg" className="mt-4">
            <a href={referralUrl} target="_blank" rel="noopener noreferrer sponsored">
              <BriefcaseBusiness className="mr-2 h-4 w-4" /> Apply now — it&rsquo;s free
            </a>
          </Button>
        </div>
      </section>
    </div>
  );
}
