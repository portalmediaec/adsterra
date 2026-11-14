import { getAdSlot } from "@/lib/ads";
import { ScriptInjector } from "./ScriptInjector";

/**
 * Mounts the global "invisible" ad scripts (Social Bar in <head>, Popunder
 * before </body>). Both are fetched from the database and only injected when
 * enabled by the Ad Manager.
 */
export async function GlobalAds() {
  const [socialBar, popunder] = await Promise.all([
    getAdSlot("social-bar"),
    getAdSlot("popunder"),
  ]);

  return (
    <>
      {socialBar?.enabled && socialBar.code.trim() && (
        <ScriptInjector code={socialBar.code} enabled={socialBar.enabled} target="head" device={socialBar.device} />
      )}
      {popunder?.enabled && popunder.code.trim() && (
        <ScriptInjector code={popunder.code} enabled={popunder.enabled} target="body" device={popunder.device} />
      )}
    </>
  );
}
