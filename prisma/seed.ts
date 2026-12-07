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

  // --- Tools (each with its own SEO page + FAQs) ---
  const sampleTools = [
    {
      slug: "qr-code-generator",
      name: "QR Code Generator",
      description:
        "Create a free, downloadable QR code for any link, text, or contact card — right in your browser, no signup required.",
      widget: "qr-generator",
      order: 1,
      metaTitle: "Free QR Code Generator Online — Download PNG",
      metaDescription:
        "Generate free QR codes for URLs, text, and Wi-Fi in seconds. Choose size, colors and error correction, then download a high-resolution PNG. No signup.",
      howTo: `## How to create a QR code
1. Type or paste your content — a URL, plain text, or anything you want to encode.
2. Pick the pixel size and error-correction level. Higher correction survives damage and logos better.
3. Optionally change the foreground and background colors to match your brand.
4. Click **Download PNG** to save your QR code. It works instantly in print and on screens.

## Tips for reliable QR codes
- Keep the content short: shorter data means a simpler, easier-to-scan code.
- Use dark foreground on a light background for maximum scanner compatibility.
- Always test the printed code with at least two different phones before mass production.`,
      faqs: [
        {
          question: "Is this QR code generator really free?",
          answer:
            "Yes. You can create unlimited QR codes for free, with no watermark, no account, and no expiration.",
        },
        {
          question: "Do the QR codes expire?",
          answer:
            "No. These are static QR codes — the content is encoded directly into the image, so they keep working forever.",
        },
        {
          question: "Can I use the generated codes commercially?",
          answer:
            "Absolutely. Use them on menus, packaging, business cards, posters, or anywhere you like — commercial use included.",
        },
        {
          question: "Does it work offline?",
          answer:
            "Yes. The QR code is generated locally in your browser using JavaScript, so once the page is loaded it works without sending data anywhere.",
        },
      ],
    },
    {
      slug: "qr-code-reader",
      name: "QR Code Reader",
      description:
        "Decode QR codes from an image on your device or scan them live with your camera. Everything runs locally — nothing is uploaded.",
      widget: "qr-reader",
      order: 2,
      metaTitle: "QR Code Reader Online — Scan from Image or Camera",
      metaDescription:
        "Read and decode QR codes online for free. Upload an image or use your camera to scan a QR code instantly. 100% private — nothing leaves your browser.",
      howTo: `## How to read a QR code
1. **From an image:** drag and drop a picture of the QR code into the drop zone, or click it to browse your files.
2. **With the camera:** click *Scan with camera*, allow the permission prompt, and point the camera at the code.
3. The decoded content appears instantly. Use **Copy** to grab the text, or **Open link** if the code contains a URL.

## Troubleshooting scans
- Make sure the whole code is visible and not blurred or cut off.
- Images with very low contrast may fail — try increasing brightness or taking a closer shot.
- Camera scanning requires a secure context (HTTPS) and permission from your browser.`,
      faqs: [
        {
          question: "Is my QR code data uploaded to a server?",
          answer:
            "No. Decoding happens entirely inside your browser with JavaScript. Your images and camera frames never leave your device.",
        },
        {
          question: "How do I scan a QR code from a saved image?",
          answer:
            "Drop the image into the upload area or click it to pick a file. The reader decodes PNG, JPG, and WebP images automatically.",
        },
        {
          question: "Why can't the scanner read my QR code?",
          answer:
            "Common causes are blur, glare, cropping, or very low resolution. Try a sharper image, get closer, or enable better lighting.",
        },
        {
          question: "Does it work on iPhone and Android?",
          answer:
            "Yes. The reader works in any modern mobile browser, and camera scanning uses the rear camera by default.",
        },
      ],
    },
    {
      slug: "video-downloader",
      name: "Video Downloader",
      description:
        "Save videos from direct file links or from pages that expose video metadata. Fast, free and browser-friendly.",
      widget: "video-downloader",
      order: 3,
      metaTitle: "Free Video Downloader Online — Save MP4 & WebM",
      metaDescription:
        "Download videos online for free. Paste a direct video link or a page with video metadata and save MP4, WebM or MOV files with a progress bar. No signup.",
      howTo: `## How to download a video
1. Copy the link of the video file, or the link of the page that hosts it.
2. Paste it into the box and click **Fetch video**.
3. Check the file name, type and size, then hit **Download** and watch the progress bar.
4. For very large files the download starts natively in your browser instead of showing a progress bar.

## Supported sources
- Direct video links ending in .mp4, .webm, .ogv, .mov or .m4v.
- Pages that expose Open Graph video metadata (og:video) — common on free stock footage sites, self-hosted videos and Wikimedia Commons.
- Streaming platforms that intentionally block downloading (YouTube, TikTok, Netflix…) are **not** supported — downloading from those services violates their terms of service.`,
      faqs: [
        {
          question: "Which websites does the Video Downloader support?",
          answer:
            "Any direct video link (files ending in .mp4, .webm, .mov, .m4v or .ogv) and any page that exposes og:video metadata, such as free stock footage sites, self-hosted videos and Wikimedia Commons. Platforms that block downloads, like YouTube or TikTok, are not supported because downloading from them violates their terms of service.",
        },
        {
          question: "Is there a file size limit?",
          answer:
            "Files up to 150 MB download with a live progress bar in the browser. Larger files (up to 500 MB) are handed to your browser's native downloader, so they stream without using memory.",
        },
        {
          question: "Do you store the videos I download?",
          answer:
            "No. Files stream through a temporary server connection to enable the download and are never saved on our servers. We keep no logs of the URLs you fetch.",
        },
        {
          question: "Why is my link not working?",
          answer:
            "The most common causes are: the page does not expose a direct video file, the video uses encrypted or segmented streaming (HLS/DASH), or the site blocks automated access. Only direct video files and og:video pages can be downloaded.",
        },
      ],
    },
    {
      slug: "domain-name-generator",
      name: "Domain Name Generator",
      description:
        "Brainstorm brandable domain ideas from one keyword and instantly check which look available — powered by public DNS, right in your browser.",
      widget: "domain-generator",
      order: 4,
      metaTitle: "Free Domain Name Generator — Instant Availability Check",
      metaDescription:
        "Generate brandable domain name ideas from your keyword and check availability for .com, .io, .dev and more. Fast, free and browser-based.",
      howTo: `## How to find a great domain name
1. Type one keyword — your brand, project or niche — into the box.
2. Pick the extensions you care about (.com, .io, .dev and more).
3. Hit **Generate names** to get up to 24 brandable ideas, from exact matches to creative prefixes and suffixes.
4. Each idea is checked against public DNS servers: if a domain has no DNS records at all, it is most likely unregistered.
5. Copy your favourites or open a registrar search to buy the one you love.

## Choosing the right extension
- **.com** is still the safest pick for credibility and type-in traffic.
- **.io, .dev and .tech** are popular with developer tools and SaaS products.
- **.ai** works well for AI products, but premium pricing is common.
- Avoid lookalike tricks (0 for o, 1 for l) — they leak traffic and confuse users.`,
      faqs: [
        {
          question: "How does the availability check work?",
          answer:
            "When a domain is registered it almost always has nameservers attached, so the tool queries public DNS servers (DNS-over-HTTPS) for NS records. If a domain returns no record at all (NXDOMAIN), it is very likely unregistered. It is a fast, reliable estimate — the definitive answer is always your registrar's checkout page.",
        },
        {
          question: "Can I buy the domain directly here?",
          answer:
            "No. The generator is a free brainstorming and checking tool. Every result includes a link that opens a registrar search so you can review the real price and buy it there.",
        },
        {
          question: "Which extensions are supported?",
          answer:
            "You can toggle .com, .net, .org, .io, .dev, .app, .ai, .co, .xyz, .online, .site and .tech, and combine your keyword with as many extensions as you like.",
        },
        {
          question: "Are the results 100% accurate?",
          answer:
            "The DNS-based estimate is very accurate for normal domains, but edge cases exist: domains registered without nameservers can look available, and some premium or reserved names are excluded. Always confirm on the registrar's site before committing to a name.",
        },
      ],
    },
    {
      slug: "hosting-cost-calculator",
      name: "Hosting Cost Calculator",
      description:
        "Estimate the bandwidth and storage your site really needs, project 12 months of growth and compare hosting plan costs before you buy.",
      widget: "hosting-calculator",
      order: 5,
      metaTitle: "Free Hosting Cost Calculator — Bandwidth & Plan Comparison",
      metaDescription:
        "Calculate your website's monthly bandwidth and storage from real traffic numbers, project one year of growth and compare shared, VPS, cloud and dedicated plan costs.",
      howTo: `## How to estimate your hosting needs
1. Enter your monthly pageviews, pages per visit and average page size — your analytics dashboard has all three.
2. Add the storage your files need and your expected monthly growth.
3. The calculator works out your monthly bandwidth now and 12 months from now.
4. Compare the reference plans (shared, VPS, cloud, dedicated) — edit their prices to match the quotes you received.
5. Pick the cheapest plan that still covers your projected traffic with headroom.

## Rules of thumb
- Bandwidth ≈ pageviews × pages per visit × page size. A page 100 KB lighter saves real money at scale.
- Always leave 30–50% headroom over your estimate for traffic spikes and caching overhead.
- "Unmetered" plans still have CPU and RAM limits — check those columns in your provider's table too.
- A CDN in front of your site can cut origin bandwidth by 60–90% for static content.`,
      faqs: [
        {
          question: "How is the bandwidth estimate calculated?",
          answer:
            "Monthly bandwidth = pageviews × pages per visit × average page size. For example, 50,000 visits × 3 pages × 1.5 MB ≈ 220 GB per month. The 12-month projection applies your monthly growth rate on top of that number.",
        },
        {
          question: "Are the plan prices realistic?",
          answer:
            "The defaults are average market prices — shared around $3.50, VPS around $12, cloud around $25 and dedicated around $80 per month. Every price field is editable, so you can paste the exact quotes from your provider and compare them against your measured needs.",
        },
        {
          question: "My provider offers unlimited bandwidth — do I still need this?",
          answer:
            "Yes, for a different reason. Unlimited plans are limited by CPU and RAM, and serving heavy traffic from an overloaded shared server hurts your SEO and conversion rates. Knowing your real bandwidth helps you decide when it is time to upgrade.",
        },
        {
          question: "Does this calculator store my traffic data?",
          answer:
            "No. Every calculation runs locally in your browser — your numbers are never sent to a server, saved or shared.",
        },
      ],
    },
    {
      slug: "link-shortener",
      name: "Link Shortener",
      description:
        "Turn long URLs into clean short links with click tracking and instant QR codes — free, fast, no signup.",
      widget: "link-shortener",
      order: 6,
      metaTitle: "Free Link Shortener — Short URLs with Click Tracking",
      metaDescription:
        "Shorten long URLs for free and track clicks on every link. Instant QR code included for each short link. No signup required.",
      howTo: `## How to shorten a link
1. Paste the long URL into the box and hit **Shorten**.
2. Copy your short link — it looks like yoursite.com/s/x7Kp2q — or download its QR code.
3. Share it anywhere: social bios, print, messaging apps.
4. Come back any time: the **Recent links** list shows how many clicks each link received.

## Good to know
- Short links redirect instantly (HTTP 302) — no interstitials, no delays.
- Every redirect is counted, so you can measure which links actually get traffic.
- Only public http(s) links are allowed; private or local addresses are rejected for safety.
- Your recent-links list lives in your browser (localStorage) — clearing it never deletes the links themselves.`,
      faqs: [
        {
          question: "Are the short links permanent?",
          answer:
            "Yes. Once created, a short link keeps working and redirects to the destination URL. Nothing expires. Shortening the same URL again always returns the existing link instead of creating a duplicate.",
        },
        {
          question: "Can I see how many people clicked?",
          answer:
            "Yes. Every link has a built-in click counter that increments on each visit. The Recent links list on the tool page refreshes the counts every time you open it.",
        },
        {
          question: "What kind of URLs can I shorten?",
          answer:
            "Any public http or https link. For safety we reject private, local and malformed addresses (localhost, internal IPs, non-web schemes) as well as links longer than 2,048 characters.",
        },
        {
          question: "Is there a redirect page with ads or delays?",
          answer:
            "No. Redirects are immediate HTTP 302s — visitors go straight to the destination, which keeps the experience fast and spam-free.",
        },
      ],
    },
    {
      slug: "ai-video-generator",
      name: "AI Video Generator",
      description:
        "Fill in a short onboarding form about your company and campaign — AI writes the script and renders a short promo video for you.",
      widget: "ai-video-generator",
      order: 7,
      metaTitle: "Free AI Video Generator — Promo Videos from a Company Brief",
      metaDescription:
        "Create promo videos with AI in minutes. Fill in your company details, video goals and promotion specifics, get a ready-made script plus a short AI-rendered clip. Free, no signup.",
      howTo: `## How to create an AI promo video
1. Complete the onboarding form: company name, industry, what you do, your audience and your slogan.
2. Describe the video you want: goal (promotional, launch, explainer…), visual style, aspect ratio, clip length, render quality and script language.
3. If you chose a **promotional video**, add the promotion specifics: offer, promo code, validity, call to action and landing URL.
4. Review everything and hit **Generate video**. The AI writes a scene-by-scene script first, then renders a short clip from it.
5. Watch the result, download the video and copy the script to record your own voiceover or reuse it anywhere.

## Getting better videos
- Be specific in the company description — concrete products and benefits beat generic marketing talk.
- Short clips (5 seconds) are abstract and cinematic; longer clips can show a simple story.
- Use **Fast render** while testing ideas and **High quality** for the final version.
- The AI clip has no voiceover by design — use the generated script with any TTS tool or your own voice.`,
      faqs: [
        {
          question: "What exactly do I get from the AI Video Generator?",
          answer:
            "Two deliverables: a complete video script (title, hook, scene-by-scene visuals, voiceover lines, on-screen text, call to action and hashtags) and a short AI-rendered video clip (5 or 10 seconds) generated from your brief. The script is yours to reuse in any video editor or with any voiceover tool.",
        },
        {
          question: "How long does generation take?",
          answer:
            "The script is written in about 10-20 seconds. The video render usually takes 1-3 minutes, sometimes longer for high quality renders. You can keep the page open and watch the progress, and your recent videos are saved in the browser so you can come back to them.",
        },
        {
          question: "Can I use the videos commercially?",
          answer:
            "Yes, the script and the generated clip are intended for commercial use such as social ads and product promos. AI-generated clips are short and best used as b-roll or hook footage — add your branding, voiceover and product shots in an editor for a full commercial.",
        },
        {
          question: "Why does my video fail or look different from the script?",
          answer:
            "AI video models interpret prompts creatively and can occasionally fail on unusual subjects. If a render fails, tweak your description (avoid brand names, text overlays and people's likeness) and try again. The script is always delivered first, so you never lose the creative work.",
        },
      ],
    },
  ];

  for (const t of sampleTools) {
    const { faqs, ...rest } = t;
    const tool = await db.tool.upsert({
      where: { slug: t.slug },
      update: {},
      create: { ...rest, published: true },
    });
    const existingFaqs = await db.toolFaq.count({ where: { toolId: tool.id } });
    if (existingFaqs === 0) {
      for (const [i, f] of faqs.entries()) {
        await db.toolFaq.create({
          data: { toolId: tool.id, question: f.question, answer: f.answer, order: i },
        });
      }
    }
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
