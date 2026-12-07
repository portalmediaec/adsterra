/**
 * Post-build helper for self-hosted / sandbox production runs.
 *
 * `next build` with `output: "standalone"` does not copy `public/` and
 * `.next/static` into the standalone folder, so `bun .next/standalone/server.js`
 * would 404 assets. This script copies them when the folder exists.
 *
 * On Vercel this runs too, but it is a harmless no-op: the platform serves
 * static assets itself and any extra files in the build dir are ignored.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const staticDir = path.join(root, ".next", "static");
const publicDir = path.join(root, "public");
const standaloneDir = path.join(root, ".next", "standalone");

if (!fs.existsSync(standaloneDir)) {
  console.log("[post-build] no .next/standalone output, skipping asset copy");
} else {
  if (fs.existsSync(staticDir)) {
    fs.cpSync(staticDir, path.join(standaloneDir, ".next", "static"), { recursive: true });
    console.log("[post-build] copied .next/static -> standalone");
  }
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, path.join(standaloneDir, "public"), { recursive: true });
    console.log("[post-build] copied public -> standalone");
  }
}
