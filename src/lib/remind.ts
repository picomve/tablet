import { neon } from "@neondatabase/serverless";
import { sendNotification, WebPushError } from "web-push";
import { remindCount, todayOf, type Subscription } from "./reminder-rules";
import { SITE_URL } from "./site";

type Row = { endpoint: string; keys: Subscription["keys"]; days: string[] };

/** Yalnızca sunucuda: tekrar günü gelen cihazlara bildirim gönderir. */
export async function remind(now: Date) {
  const sql = neon(process.env.DATABASE_URL!);
  const today = todayOf(now);
  const rows = (await sql`
    select adres as endpoint, anahtarlar as keys, gunler as days from hatirlatmalar
    where gonderildi is distinct from ${today}::date`) as Row[];
  const vapidDetails = {
    subject: SITE_URL,
    publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    privateKey: process.env.VAPID_PRIVATE_KEY!,
  };
  const result = { sent: 0, gone: 0, failed: 0 };

  async function send({ endpoint, keys, days }: Row) {
    const count = remindCount(days, today);
    if (count === 0) return;
    // Görev iki kez çalışırsa bildirim yine bir kez gider.
    const [claimed] = await sql`
      update hatirlatmalar set gonderildi = ${today}::date
      where adres = ${endpoint} and gonderildi is distinct from ${today}::date returning 1`;
    if (!claimed) return;
    const message = { title: "Tekrar günü", body: `${count} metnin tekrar zamanı geldi.` };
    try {
      await sendNotification({ endpoint, keys }, JSON.stringify(message), {
        vapidDetails,
        TTL: 12 * 3600,
        timeout: 10_000,
      });
      result.sent++;
    } catch (error) {
      const status = error instanceof WebPushError ? error.statusCode : 0;
      if (status === 404 || status === 410) {
        // Uygulama kaldırılmış ya da izin geri alınmış.
        await sql`delete from hatirlatmalar where adres = ${endpoint}`;
        result.gone++;
      } else {
        console.error("Bildirim gitmedi", status || error);
        result.failed++;
      }
    }
  }

  for (let i = 0; i < rows.length; i += 50) await Promise.all(rows.slice(i, i + 50).map(send));
  return result;
}
