import { db } from "@/lib/db";

export type AdDevice = "all" | "mobile" | "desktop";

export interface AdSlotData {
  id: string;
  name: string;
  code: string;
  enabled: boolean;
  device: AdDevice;
}

export async function getAdSlot(id: string): Promise<AdSlotData | null> {
  try {
    const slot = await db.adSlot.findUnique({ where: { id } });
    if (!slot) return null;
    return {
      id: slot.id,
      name: slot.name,
      code: slot.code,
      enabled: slot.enabled,
      device: (slot.device as AdDevice) || "all",
    };
  } catch {
    return null;
  }
}

export async function getAdSlots(ids: string[]): Promise<Record<string, AdSlotData>> {
  const entries = await Promise.all(ids.map(async (id) => [id, await getAdSlot(id)] as const));
  const result: Record<string, AdSlotData> = {};
  for (const [id, slot] of entries) if (slot) result[id] = slot;
  return result;
}

export interface DirectLink {
  url: string;
  label: string;
}

/**
 * Resolve the Smart Direct Link for a given post.
 * Per-article override wins, otherwise the global "direct-link" ad slot is used.
 */
export async function getDirectLink(
  post?: { directLinkOverride?: string | null; directLinkLabel?: string | null } | null
): Promise<DirectLink | null> {
  if (post?.directLinkOverride && post.directLinkOverride.trim()) {
    return {
      url: post.directLinkOverride.trim(),
      label: post.directLinkLabel?.trim() || "Continue",
    };
  }
  const slot = await getAdSlot("direct-link");
  if (slot?.enabled && slot.code.trim()) {
    return { url: slot.code.trim(), label: "Continue" };
  }
  return null;
}
