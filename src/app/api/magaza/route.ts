import { neon } from "@neondatabase/serverless";
import type { ShopGroup, ShopItem } from "@/lib/shop";

// İçerik seyrek değişir; Vercel cevabı bir saat saklar, veritabanı her ziyarette uyanmaz.
const CACHED = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };

/** id yoksa grupların listesini, varsa o grubu kartlarıyla döner. */
export async function GET(request: Request) {
  const sql = neon(process.env.DATABASE_URL!);
  const id = new URL(request.url).searchParams.get("id");

  if (id === null) {
    const items = (await sql`
      select id, ad as name, aciklama as description, konu as subject,
             jsonb_array_length(kartlar) as count,
             jsonb_path_query_array(kartlar, '$[0 to 4][0]') as sample
      from magaza_gruplari order by sira`) as ShopItem[];
    return Response.json(items, { headers: CACHED });
  }

  const [group] = (await sql`
    select id, ad as name, dil as lang, kartlar as cards
    from magaza_gruplari where id = ${id}`) as ShopGroup[];
  if (!group) return Response.json({ error: "missing" }, { status: 404 });
  return Response.json(group, { headers: CACHED });
}
