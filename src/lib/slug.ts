/** Convert a title into a URL-friendly slug. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Estimate reading time in minutes (~200 wpm). */
export function readingTime(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~\-]/g, " ")
    .trim();
  if (!text) return 1;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Extract H2/H3 headings for an automatic table of contents. */
export interface TocItem {
  id: string;
  text: string;
  level: number;
}

export function extractToc(markdown: string): TocItem[] {
  const lines = markdown.split("\n");
  const items: TocItem[] = [];
  let inFence = false;
  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = /^(#{2,3})\s+(.*)$/.exec(line.trim());
    if (m) {
      const level = m[1].length;
      const text = m[2].replace(/[#*`_]/g, "").trim();
      items.push({ id: slugify(text), text, level });
    }
  }
  return items;
}

/**
 * Split Markdown into top-level blocks separated by blank lines, while keeping
 * fenced code blocks intact (they may contain blank lines internally).
 */
export function splitMarkdownBlocks(markdown: string): string[] {
  const lines = markdown.split("\n");
  const blocks: string[] = [];
  let current: string[] = [];
  let inFence = false;

  const flush = () => {
    if (current.length) {
      const text = current.join("\n").trim();
      if (text) blocks.push(text);
      current = [];
    }
  };

  for (const line of lines) {
    if (line.trim().startsWith("```") || line.trim().startsWith("~~~")) {
      inFence = !inFence;
      current.push(line);
      continue;
    }
    if (!inFence && line.trim() === "") {
      flush();
      continue;
    }
    current.push(line);
  }
  flush();
  return blocks;
}

/** Whether a block is a plain paragraph (not a heading/list/code/quote/table). */
function isParagraphBlock(block: string): boolean {
  const first = block.trim().split("\n")[0] || "";
  return !/^(#{1,6}\s|>|```|~~~|[-*+]\s|\d+\.\s|\|)/.test(first);
}

/**
 * Returns the block index AFTER which the in-article ad should be injected
 * (i.e. immediately after the 2nd paragraph). If the article doesn't contain
 * two plain paragraphs (e.g. heading-heavy posts), it falls back to injecting
 * after the 2nd block so the ad still lands in the middle of the content.
 * Returns -1 when there is nothing to inject between.
 */
export function getInArticleAdBlockIndex(markdown: string): number {
  const blocks = splitMarkdownBlocks(markdown);
  if (blocks.length === 0) return -1;

  let paraCount = 0;
  for (let i = 0; i < blocks.length; i++) {
    if (isParagraphBlock(blocks[i])) {
      paraCount += 1;
      if (paraCount === 2) return i;
    }
  }
  return blocks.length >= 2 ? 1 : -1;
}
