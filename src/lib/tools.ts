import { db } from "@/lib/db";
import { getDirectLink, type DirectLink } from "@/lib/ads";

export interface ToolFaqItem {
  question: string;
  answer: string;
  order: number;
}

export interface ToolData {
  id: string;
  slug: string;
  name: string;
  description: string;
  widget: string;
  howTo: string;
  metaTitle: string | null;
  metaDescription: string | null;
  directLinkOverride: string | null;
  directLinkLabel: string | null;
  published: boolean;
  order: number;
  faqs: ToolFaqItem[];
}

type ToolWithFaqs = {
  id: string;
  slug: string;
  name: string;
  description: string;
  widget: string;
  howTo: string;
  metaTitle: string | null;
  metaDescription: string | null;
  directLinkOverride: string | null;
  directLinkLabel: string | null;
  published: boolean;
  order: number;
  faqs: { question: string; answer: string; order: number }[];
};

function mapTool(tool: ToolWithFaqs): ToolData {
  return {
    id: tool.id,
    slug: tool.slug,
    name: tool.name,
    description: tool.description,
    widget: tool.widget,
    howTo: tool.howTo,
    metaTitle: tool.metaTitle,
    metaDescription: tool.metaDescription,
    directLinkOverride: tool.directLinkOverride,
    directLinkLabel: tool.directLinkLabel,
    published: tool.published,
    order: tool.order,
    faqs: tool.faqs.map((f) => ({ question: f.question, answer: f.answer, order: f.order })),
  };
}

export async function getPublishedTools(): Promise<ToolData[]> {
  try {
    const tools = await db.tool.findMany({
      where: { published: true },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: { faqs: { orderBy: { order: "asc" } } },
    });
    return tools.map(mapTool);
  } catch {
    return [];
  }
}

export async function getToolBySlug(slug: string): Promise<ToolData | null> {
  try {
    const tool = await db.tool.findUnique({
      where: { slug },
      include: { faqs: { orderBy: { order: "asc" } } },
    });
    return tool ? mapTool(tool) : null;
  } catch {
    return null;
  }
}

/**
 * Resolve the Smart Direct Link for a tool page.
 * Per-tool override wins, otherwise the global "direct-link" slot is used.
 */
export async function getToolDirectLink(
  tool: Pick<ToolData, "directLinkOverride" | "directLinkLabel">
): Promise<DirectLink | null> {
  if (tool.directLinkOverride && tool.directLinkOverride.trim()) {
    return {
      url: tool.directLinkOverride.trim(),
      label: tool.directLinkLabel?.trim() || "Continue",
    };
  }
  return getDirectLink(null);
}
