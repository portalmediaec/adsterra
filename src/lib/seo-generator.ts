import ZAI from "z-ai-web-dev-sdk";
import { capString, extractJsonObject } from "./llm-json";

export interface GeneratedToolSeo {
  description: string;
  metaTitle: string;
  metaDescription: string;
  howTo: string;
  faqs: Array<{ question: string; answer: string }>;
}

const SYSTEM_PROMPT =
  "You are a senior SEO copywriter for a free web-tools website aimed at a Tier-1 (US/EU) audience. You write concise, search-optimised content for tool landing pages. Always respond with a single valid JSON object and nothing else - no markdown fences, no commentary.";

function buildPrompt(name: string, description: string): string {
  const lines = [
    "Create SEO content for a new tool page.",
    `Tool name: ${name}`,
    description
      ? `Known description from the admin: ${description}`
      : "No description provided - infer the tool's purpose from its name.",
    "",
    "Return JSON exactly in this shape:",
    `{
  "description": "one or two sentences describing the tool",
  "metaTitle": "SEO page title",
  "metaDescription": "SEO meta description",
  "howTo": "## How to use ${name}\\n1. Step one\\n2. Step two\\n...\\n\\n## Tips\\n- tip one\\n- tip two",
  "faqs": [
    { "question": "...", "answer": "..." }
  ]
}`,
    "",
    "Rules:",
    '- "description": 1-2 sentences (max 200 characters), what it does plus the free/no-signup angle.',
    '- "metaTitle": max 60 characters, includes the tool name, no surrounding quotes.',
    '- "metaDescription": 140-155 characters, actionable, mentions "free" and "no signup".',
    `- "howTo": markdown string. First section "## How to use ${name}" with 3-5 numbered steps, then "## Tips" with 3-4 bullets. No markdown links inside.`,
    '- "faqs": exactly 4 question/answer pairs, answers 40-80 words, phrased like real search queries (what is / is it free / how does it work / is it safe).',
    "- Everything in English. No emojis. No placeholder text like TBD or lorem ipsum.",
  ];
  return lines.join("\n");
}

function fallbackHowTo(name: string): string {
  return `## How to use ${name}\n1. Open the tool and enter the information it asks for.\n2. Adjust the available options to fit your needs.\n3. Click the main action button to get your result.\n4. Copy or download the result and use it anywhere.\n\n## Tips\n- Everything runs free and without signup.\n- Works on desktop and mobile browsers.\n- Bookmark the page to come back any time.`;
}

/** Validates the raw LLM output into well-formed tool SEO content. */
function validateSeo(raw: unknown, name: string, originalDescription: string): GeneratedToolSeo | null {
  if (typeof raw !== "object" || raw === null) return null;
  const s = raw as Record<string, unknown>;

  const metaTitle = capString(s.metaTitle, 60);
  const metaDescription = capString(s.metaDescription, 160);
  const description = capString(s.description, 300);
  if (!metaTitle || !metaDescription || !description) return null;

  const howToRaw = capString(s.howTo, 4000);
  const howTo = howToRaw.length >= 40 ? howToRaw : fallbackHowTo(name);

  const faqsRaw = Array.isArray(s.faqs) ? s.faqs.slice(0, 4) : [];
  const faqs: Array<{ question: string; answer: string }> = [];
  for (const item of faqsRaw) {
    if (typeof item !== "object" || item === null) continue;
    const f = item as Record<string, unknown>;
    const question = capString(f.question, 200);
    const answer = capString(f.answer, 600);
    if (question && answer) faqs.push({ question, answer });
  }
  if (faqs.length < 2) return null;

  return {
    description: description || originalDescription,
    metaTitle,
    metaDescription,
    howTo,
    faqs,
  };
}

/**
 * Calls the LLM to generate complete SEO content for a tool page.
 * Throws with a human-readable message when generation fails.
 */
export async function generateToolSeo(input: {
  name: string;
  description?: string;
}): Promise<GeneratedToolSeo> {
  const name = input.name.trim();
  const description = (input.description || "").trim();

  const zai = await ZAI.create();
  const completion = await zai.chat.completions.create({
    messages: [
      { role: "assistant", content: SYSTEM_PROMPT },
      { role: "user", content: buildPrompt(name, description) },
    ],
    thinking: { type: "disabled" },
  });
  const content: unknown = completion?.choices?.[0]?.message?.content;
  const parsed =
    typeof content === "string"
      ? validateSeo(extractJsonObject(content), name, description)
      : null;

  if (!parsed) {
    throw new Error("The AI could not generate valid SEO content - please try again");
  }

  // Guarantee the howTo section even for edge-case LLM outputs.
  if (!parsed.howTo.includes("##")) parsed.howTo = fallbackHowTo(name);
  return parsed;
}
