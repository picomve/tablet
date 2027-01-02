// Mağazadaki grupları db/magaza klasöründen veritabanına yükler. Çalıştırma: npm run db:magaza
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const SUBJECTS = [
  { subject: "Fransızca", slug: "french", lang: "fr-FR", file: "fransizca" },
  { subject: "İsveççe", slug: "swedish", lang: "sv-SE", file: "isvecce" },
];
// Listeler en çok kullanılandan başlar; küçük grup, büyüğün ilk kartlarıdır.
const KINDS = [
  { slug: "verbs", file: "fiiller", name: "Fiil", noun: "fiil", sizes: [50, 250] },
  { slug: "words", file: "kelimeler", name: "Kelime", noun: "kelime", sizes: [200, 1000] },
];

/** Her satır bir kart: "ön = arka". */
async function readPairs(file) {
  const text = await readFile(new URL(`./magaza/${file}.txt`, import.meta.url), "utf8");
  const pairs = text
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.split(" = "));
  const broken = pairs.find((pair) => pair.length !== 2 || pair.some((side) => !side.trim()));
  if (broken) throw new Error(`${file}: bozuk satır: ${broken.join(" = ")}`);
  // Kartın kimliği ön yüzünden gelir; aynı ön yüz iki kez olamaz.
  const fronts = new Set(pairs.map(([front]) => front));
  if (fronts.size !== pairs.length) throw new Error(`${file}: tekrar eden ön yüz var`);
  return pairs;
}

const groups = [];
for (const { subject, slug, lang, file } of SUBJECTS) {
  for (const kind of KINDS) {
    const pairs = await readPairs(`${file}-${kind.file}`);
    for (const size of kind.sizes) {
      if (pairs.length < size) throw new Error(`${file}-${kind.file}: ${size} kart yok`);
      groups.push({
        id: `${slug}-${kind.slug}-${size}`,
        name: `${subject} ${size} ${kind.name}`,
        description: `En çok kullanılan ${size} ${kind.noun}`,
        subject,
        lang,
        cards: pairs.slice(0, size),
      });
    }
  }
}

const sql = neon(process.env.DATABASE_URL);
await sql.transaction(
  groups.map(
    (group, order) => sql`
      insert into magaza_gruplari (id, ad, aciklama, konu, dil, sira, kartlar)
      values (${group.id}, ${group.name}, ${group.description}, ${group.subject},
              ${group.lang}, ${order}, ${JSON.stringify(group.cards)}::jsonb)
      on conflict (id) do update set
        ad = excluded.ad, aciklama = excluded.aciklama, konu = excluded.konu,
        dil = excluded.dil, sira = excluded.sira, kartlar = excluded.kartlar`,
  ),
);
console.table(
  await sql`select id, ad, jsonb_array_length(kartlar) as kart from magaza_gruplari order by sira`,
);
