import { getAdSlot } from "@/lib/ads";
import { AdRenderer } from "./AdRenderer";

interface AdUnitProps {
  slotKey: string;
  className?: string;
  label?: string;
}

/**
 * Server component that resolves an ad slot from the database and renders it.
 * Returns `null` when the slot is disabled or empty so nothing leaks to the DOM.
 *
 * Usage: `<AdUnit slotKey="header" />`
 */
export async function AdUnit({ slotKey, className, label }: AdUnitProps) {
  const slot = await getAdSlot(slotKey);
  if (!slot || !slot.enabled || !slot.code.trim()) return null;
  return (
    <AdRenderer
      code={slot.code}
      enabled={slot.enabled}
      device={slot.device}
      className={className}
      label={label || slot.name}
    />
  );
}
