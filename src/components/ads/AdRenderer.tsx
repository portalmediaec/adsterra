"use client";

import { useEffect, useRef } from "react";
import type { AdDevice } from "@/lib/ads";

interface AdRendererProps {
  /** Raw ad code (HTML + <script> tags) as pasted from the ad network. */
  code: string;
  enabled: boolean;
  device?: AdDevice;
  className?: string;
  /** Optional aria label for the placeholder. */
  label?: string;
}

function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 768px)").matches;
}

/**
 * Renders ad code that contains `<script>` tags.
 *
 * React's `dangerouslySetInnerHTML` does NOT execute injected scripts, which
 * breaks ad networks like Adsterra that rely on `<script async src="...">`
 * together with global variables such as `atOptions = { ... }`.
 *
 * This component parses the raw code, re-creates every `<script>` element via
 * `document.createElement('script')` (copying attributes + inline text), and
 * appends them to the DOM so they actually execute. Non-script HTML is rendered
 * normally.
 */
export function AdRenderer({ code, enabled, device = "all", className, label }: AdRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const injectedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    if (!code || !code.trim()) return;
    if (injectedRef.current) return;

    // Device targeting — evaluated client-side.
    if (device === "desktop" && isMobileDevice()) return;
    if (device === "mobile" && !isMobileDevice()) return;

    const container = containerRef.current;
    if (!container) return;

    // Parse the raw ad code without executing anything yet.
    const holder = document.createElement("div");
    holder.innerHTML = code;

    const fragment = document.createDocumentFragment();
    const scriptNodes: HTMLScriptElement[] = [];

    Array.from(holder.childNodes).forEach((node) => {
      if (node.nodeName === "SCRIPT") {
        scriptNodes.push(node as HTMLScriptElement);
      } else {
        fragment.appendChild(node.cloneNode(true));
      }
    });

    // Append non-script markup first.
    container.appendChild(fragment);

    // Re-create each script so the browser actually executes it.
    scriptNodes.forEach((oldScript) => {
      const fresh = document.createElement("script");
      for (const attr of Array.from(oldScript.attributes)) {
        fresh.setAttribute(attr.name, attr.value);
      }
      if (oldScript.textContent && oldScript.textContent.trim()) {
        fresh.textContent = oldScript.textContent;
      }
      container.appendChild(fresh);
    });

    injectedRef.current = true;
  }, [code, enabled, device]);

  if (!enabled || !code || !code.trim()) return null;

  return (
    <div
      ref={containerRef}
      className={className}
      data-ad-slot="true"
      role="complementary"
      aria-label={label || "Advertisement"}
    />
  );
}
