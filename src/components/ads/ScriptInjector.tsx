"use client";

import { useEffect, useRef } from "react";
import type { AdDevice } from "@/lib/ads";

interface ScriptInjectorProps {
  code: string;
  enabled: boolean;
  /** Where to append the parsed scripts. */
  target: "head" | "body";
  device?: AdDevice;
}

function isMobileDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 768px)").matches;
}

/**
 * Injects "invisible" global ad scripts (Social Bar, Popunder) into either
 * <head> or before </body>. Scripts are re-created with createElement so they
 * execute, mirroring the AdRenderer behaviour but without a visible container.
 */
export function ScriptInjector({ code, enabled, target, device = "all" }: ScriptInjectorProps) {
  const injectedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !code || !code.trim()) return;
    if (injectedRef.current) return;
    if (device === "desktop" && isMobileDevice()) return;
    if (device === "mobile" && !isMobileDevice()) return;

    const root = target === "head" ? document.head : document.body;
    if (!root) return;

    const holder = document.createElement("div");
    holder.innerHTML = code;

    Array.from(holder.childNodes).forEach((node) => {
      if (node.nodeName === "SCRIPT") {
        const oldScript = node as HTMLScriptElement;
        const fresh = document.createElement("script");
        for (const attr of Array.from(oldScript.attributes)) {
          fresh.setAttribute(attr.name, attr.value);
        }
        if (oldScript.textContent && oldScript.textContent.trim()) {
          fresh.textContent = oldScript.textContent;
        }
        root.appendChild(fresh);
      } else if (node.nodeName === "LINK" || node.nodeName === "META") {
        // Allow <link>/<meta> for verification style tags.
        const el = document.createElement(node.nodeName.toLowerCase());
        const src = node as HTMLElement;
        for (const attr of Array.from((src as any).attributes || [])) {
          el.setAttribute(attr.name, attr.value);
        }
        root.appendChild(el);
      }
    });

    injectedRef.current = true;
  }, [code, enabled, target, device]);

  return null;
}
