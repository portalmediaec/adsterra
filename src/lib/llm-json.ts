/**
 * Shared helpers for extracting strict JSON objects out of raw LLM responses.
 * LLMs frequently wrap JSON in prose or markdown fences, and occasionally emit
 * invalid JSON (e.g. bare #hashtag tokens); these helpers tolerate both.
 */

export function tryParseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Extracts the first balanced JSON object found in a raw LLM response.
 * Falls back to a light repair pass for common LLM slips (unquoted tokens).
 */
export function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .replace(/```json/gi, "```")
    .replace(/```/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  if (start === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) {
        const slice = cleaned.slice(start, i + 1);
        const direct = tryParseJson(slice);
        if (direct !== null) return direct;
        // Repair common LLM slip: bare #hashtag tokens left unquoted in arrays.
        const repaired = slice.replace(/([{,\[]\s*)(#[A-Za-z0-9_]+)/g, '$1"$2"');
        return tryParseJson(repaired);
      }
    }
  }
  return null;
}

/** Clip a string to a maximum length, trimming surrounding whitespace first. */
export function capString(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}
