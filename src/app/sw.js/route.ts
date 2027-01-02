import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Yalnızca derlemede çalışır. Sürüm her yayında değişir; tarayıcı yeniliği böyle anlar.
export const dynamic = "force-static";

export async function GET() {
  const source = await readFile(join(process.cwd(), "src/offline/worker.js"), "utf8");
  const version = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? Date.now().toString(36);
  return new Response(`const VERSION = ${JSON.stringify(version)};\n${source}`, {
    headers: { "Content-Type": "text/javascript; charset=utf-8" },
  });
}
