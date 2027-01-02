import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { readData } from "@/lib/cards";
import { isKey } from "@/lib/sync-key";

/** Vercel'in istek sınırının altında; yıllarca cevap geçmişine yeter. */
const MAX_BYTES = 4_000_000;

type Row = { version: number; data: unknown };

// Derlemede ortam değişkeni olmayabilir; bağlantı istek gelince kurulur.
const database = () => neon(process.env.DATABASE_URL!);

const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function keyHash(request: Request): string | null {
  const key = request.headers.get("authorization")?.replace(/^Bearer /, "");
  return isKey(key) ? createHash("sha256").update(key).digest("hex") : null;
}

async function find(hash: string): Promise<Row | undefined> {
  const rows = await database()`
    select surum as version, veri as data from kitapliklar where anahtar_ozeti = ${hash}`;
  return rows[0] as Row | undefined;
}

export async function GET(request: Request) {
  const hash = keyHash(request);
  if (!hash) return reply({ error: "key" }, 401);
  const row = await find(hash);
  return row ? reply(row) : reply({ error: "missing" }, 404);
}

/** base, istemcinin üzerine yazdığı sürümdür; 0 ise kayıt yeni açılır. */
export async function PUT(request: Request) {
  const hash = keyHash(request);
  if (!hash) return reply({ error: "key" }, 401);

  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_BYTES) return reply({ error: "size" }, 413);
  let body: { base?: unknown; data?: unknown } | null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  const base = body?.base;
  const data = readData(body?.data);
  if (!data || !Number.isInteger(base)) return reply({ error: "body" }, 400);

  const sql = database();
  const json = JSON.stringify(data);
  const saved =
    base === 0
      ? await sql`
          insert into kitapliklar (anahtar_ozeti, veri) values (${hash}, ${json}::jsonb)
          on conflict do nothing returning surum as version`
      : await sql`
          update kitapliklar set veri = ${json}::jsonb, surum = surum + 1, guncellendi = now()
          where anahtar_ozeti = ${hash} and surum = ${base as number}
          returning surum as version`;
  if (saved[0]) return reply(saved[0]);

  // Bu arada başka bir cihaz yazmış: güncel hali dön, istemci birleştirip yeniden dener.
  const row = await find(hash);
  return row ? reply(row, 409) : reply({ error: "missing" }, 404);
}
