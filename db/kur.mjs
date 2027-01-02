// Tabloları oluşturur; var olanlara dokunmaz. Çalıştırma: npm run db:kur
import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
const text = await readFile(new URL("./kurulum.sql", import.meta.url), "utf8");
const statements = text
  .replace(/--.*$/gm, "")
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);
for (const statement of statements) await sql.query(statement);

const columns = await sql`
  select table_name, column_name, data_type from information_schema.columns
  where table_schema = 'public' order by table_name, ordinal_position`;
console.table(columns);
