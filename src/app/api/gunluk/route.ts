import { handleSchedule } from "@vercel/schedules";
import { remind } from "@/lib/remind";

export const maxDuration = 60;

/** Her sabah çalışır. Vercel'de dışarıya kapalıdır, yalnızca zamanlayıcı çağırır (vercel.json). */
export const POST = handleSchedule(async () => {
  console.log("Bildirimler", await remind(new Date()));
});
