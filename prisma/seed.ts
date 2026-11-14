import { db } from "../src/lib/db";

async function main() {
  // --- Site settings (singleton) ---
  await db.siteSetting.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      siteName: "ToolHub",
      tagline: "Free Web Tools & Resource Guides",
      description:
        "ToolHub is a free collection of fast web tools and in-depth guides on productivity, tech tools, finance and more.",
      pinterest: "https://pinterest.com",
      xUrl: "https://x.com",
      facebook: "https://facebook.com",
      contactEmail: "support@toolhub.example",
      googleVerification: "",
      defaultDirectLink: "",
    },
  });

  // --- Ad slots ---
  const slots = [
    { id: "header", name: "Header Banner (728x90 / 320x50)" },
    { id: "sidebar", name: "Sidebar Banner (300x250)" },
    { id: "in-article", name: "In-Article Banner (300x250 / Native)" },
    { id: "social-bar", name: "Social Bar (Global Head Script)" },
    { id: "popunder", name: "Popunder (Global Body Script)" },
    { id: "direct-link", name: "Default Smart Direct Link" },
  ];
  for (const s of slots) {
    await db.adSlot.upsert({
      where: { id: s.id },
      update: {},
      create: { id: s.id, name: s.name, code: "", enabled: false, device: "all" },
    });
  }

  // --- Categories ---
  const categories = [
    { name: "Tech Tools", slug: "tech-tools", color: "#16a34a" },
    { name: "Guides", slug: "guides", color: "#ea580c" },
    { name: "Productivity", slug: "productivity", color: "#9333ea" },
    { name: "Finance", slug: "finance", color: "#0891b2" },
  ];
  const catMap: Record<string, string> = {};
  for (const c of categories) {
    const cat = await db.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    catMap[c.slug] = cat.id;
  }

  // --- Sample posts ---
  const samplePosts = [
    {
      title: "10 Free Online Tools That Save Hours Every Week",
      slug: "10-free-online-tools-save-hours",
      excerpt:
        "A curated list of free web tools that quietly supercharge your workflow, from QR generators to calculators.",
      categorySlug: "tech-tools",
      content: `Working smarter is the only sustainable way to get more done. Below you'll find ten free online tools that the ToolHub team uses daily.

## 1. QR Code Generator
A reliable QR code generator turns any link, Wi-Fi credential, or contact card into a scannable code in seconds. It's perfect for menus, business cards, and packaging.

## 2. Password Strength Calculator
Estimating how long a password would take to crack helps you set realistic security policies without paying for an enterprise tool.

## 3. Markdown to HTML Converter
If you write documentation, converting Markdown to clean HTML saves you from hand-coding tags while keeping content portable.

## 4. Unit & Currency Converters
Quick conversions remove friction from travel planning, cooking, and international shopping. Look for converters that update rates in real time.

## 5. Image Compressor
A good image compressor can shrink page weight by 60% with no visible quality loss, which is critical for SEO and Core Web Vitals.

## 6. Color Palette Generator
Designers and developers both benefit from a fast palette generator that exports HEX, RGB, and Tailwind-friendly values.

## 7. JSON Formatter
Pretty-printing and validating JSON is a daily task for anyone touching an API. A browser-based formatter avoids installing heavyweight IDEs.

## 8. Word & Character Counter
Writers, students, and SEO specialists all rely on counters to hit target lengths for meta descriptions and essays.

## 9. Time Zone Converter
Remote teams live and die by time zone math. A clean converter prevents the dreaded "I thought the meeting was at 3pm my time" moment.

## 10. Habit Tracker Templates
Tracking habits on a simple grid is surprisingly powerful. Pair a template with a free QR code so you can scan into your tracker from any device.

## Final thoughts
Free tools remove the barrier to trying something new. Bookmark this page and come back whenever you need a quick win.`,
      metaTitle: "10 Free Online Tools That Save Hours Every Week | ToolHub",
      metaDescription:
        "Discover 10 free online tools that save hours every week, including a QR code generator, image compressor, and JSON formatter.",
      featured: true,
    },
    {
      title: "The Complete Beginner's Guide to Productivity Systems",
      slug: "beginners-guide-to-productivity-systems",
      excerpt:
        "Understand GTD, Time Blocking, and the Eisenhower Matrix so you can build a productivity system that actually sticks.",
      categorySlug: "productivity",
      content: `Productivity is not about doing more; it's about doing what matters consistently. This guide breaks down the systems that work.

## Why systems beat motivation
Motivation is a feeling and feelings fluctuate. A system externalizes decisions so you keep moving even on low-energy days.

## Getting Things Done (GTD)
David Allen's GTD method rests on five steps: capture, clarify, organize, reflect, and engage. The goal is an empty inbox for your mind.

## Time blocking
Time blocking assigns every hour a purpose. Calendar your deep work, shallow work, and rest so nothing falls through the cracks.

## The Eisenhower Matrix
Sort tasks by urgency and importance into four quadrants. Do, schedule, delegate, and delete. It's a fast way to triage a chaotic to-do list.

## Build your own stack
No single system works for everyone. Combine GTD's capture habit with time blocking's calendar discipline and the Eisenhower Matrix's prioritization.

## Avoiding burnout
Productivity without recovery leads to burnout. Schedule downtime as seriously as meetings and protect your sleep.

## Final thoughts
Start small. Pick one system, use it for two weeks, then iterate. A productivity system is a living thing you refine for years.`,
      metaTitle: "Beginner's Guide to Productivity Systems | ToolHub",
      metaDescription:
        "A complete beginner's guide to productivity systems including GTD, time blocking, and the Eisenhower Matrix.",
      featured: false,
    },
    {
      title: "Personal Finance Basics: Budgeting That Actually Works",
      slug: "personal-finance-basics-budgeting",
      excerpt:
        "A no-nonsense introduction to budgeting, the 50/30/20 rule, and how to build an emergency fund from scratch.",
      categorySlug: "finance",
      content: `Budgeting is the foundation of financial peace. This guide covers the frameworks that turn income into stability.

## The 50/30/20 rule
Split after-tax income into needs (50%), wants (30%), and savings (20%). It's simple enough to stick with and flexible enough to adapt.

## Track every dollar
You can't improve what you don't measure. Use a spreadsheet or a free tracker to log spending for one month. Patterns will jump out.

## Build an emergency fund
Aim for three to six months of expenses in a separate, liquid account. This buffer prevents debt spirals when life surprises you.

## Pay down high-interest debt
Credit card interest compounds against you. Attack the highest rate first while paying minimums elsewhere, the avalanche method.

## Automate the boring parts
Schedule transfers on payday so saving happens before you can spend. Automation is the closest thing to a free lunch in personal finance.

## Invest early, even small amounts
Compound growth rewards time more than timing. Start with a low-cost index fund and increase contributions as income grows.

## Final thoughts
Budgeting isn't restriction; it's intention. A good budget tells your money where to go instead of wondering where it went.`,
      metaTitle: "Personal Finance Basics: Budgeting That Works | ToolHub",
      metaDescription:
        "Learn personal finance basics including the 50/30/20 rule, emergency funds, and debt payoff strategies that actually work.",
      featured: false,
    },
  ];

  for (const p of samplePosts) {
    const { categorySlug, ...rest } = p;
    await db.post.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        ...rest,
        published: true,
        categoryId: catMap[categorySlug],
        coverImage:
          "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1200&q=70&auto=format&fit=crop",
      },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
