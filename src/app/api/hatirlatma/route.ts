import { neon } from "@neondatabase/serverless";
import { keyHash } from "@/lib/key-hash";
import { isEndpoint, readDays, readSubscription } from "@/lib/reminder-rules";

const MAX_LENGTH = 20_000;

const database = () => neon(process.env.DATABASE_URL!);
const done = () => new Response(null, { status: 204 });
const bad = () => Response.json({ error: "body" }, { status: 400 });

async function readBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text();
  if (text.length > MAX_LENGTH) return {};
  try {
    return Object(JSON.parse(text));
  } catch {
    return {};
  }
}

/**
 * Tekrar günlerini yazar. Bildirimi açık cihaz aboneliğini de yollar; kapalı olan
 * yalnızca aynı eşitlemedeki diğer cihazların günlerini yeniler.
 */
export async function PUT(request: Request) {
  const body = await readBody(request);
  const days = readDays(body.days);
  const subscription = body.subscription ? readSubscription(body.subscription) : null;
  const hash = keyHash(request);
  if (!days || (body.subscription ? !subscription : !hash)) return bad();

  const sql = database();
  const json = JSON.stringify(days);
  if (subscription) {
    await sql`
      insert into hatirlatmalar (adres, anahtarlar, gunler, anahtar_ozeti)
      values (${subscription.endpoint}, ${JSON.stringify(subscription.keys)}::jsonb, ${json}::jsonb, ${hash})
      on conflict (adres) do update set
        anahtarlar = excluded.anahtarlar, gunler = excluded.gunler,
        anahtar_ozeti = excluded.anahtar_ozeti, guncellendi = now()`;
  }
  if (hash) {
    await sql`
      update hatirlatmalar set gunler = ${json}::jsonb, guncellendi = now()
      where anahtar_ozeti = ${hash} and gunler <> ${json}::jsonb`;
  }
  return done();
}

/** Bildirim adresi tahmin edilemez; bilen cihazın kendisidir. */
export async function DELETE(request: Request) {
  const { endpoint } = await readBody(request);
  if (!isEndpoint(endpoint)) return bad();
  await database()`delete from hatirlatmalar where adres = ${endpoint}`;
  return done();
}
