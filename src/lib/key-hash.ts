import { createHash } from "node:crypto";
import { isKey } from "./sync-key";

/** Yalnızca sunucuda: istekteki eşitleme anahtarının özeti, yoksa null. */
export function keyHash(request: Request): string | null {
  const key = request.headers.get("authorization")?.replace(/^Bearer /, "");
  return isKey(key) ? createHash("sha256").update(key).digest("hex") : null;
}
