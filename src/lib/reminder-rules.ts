/** Bildirim sunucusunun kuralları: gelen isteğin kontrolü ve kime ne zaman yazılacağı. */

const TIME_ZONE = "Europe/Istanbul";
/** Tekrar yapılmadıysa gününden bu kadar gün sonra yeniden hatırlatılır, sonra bırakılır. */
const REMIND_AFTER = [0, 1, 3, 7];
const MAX_DAYS = 500;

export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string } };

/** Yalnızca tarayıcıların bildirim sunucuları; başka bir adrese istek attırılamasın. */
const PUSH_HOSTS =
  /(^|\.)(googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

export function isEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2000 || !URL.canParse(value)) return false;
  const { protocol, hostname, port } = new URL(value);
  return protocol === "https:" && port === "" && PUSH_HOSTS.test(hostname);
}

const isSecret = (value: unknown, bytes: number): value is string =>
  typeof value === "string" &&
  /^[\w-]+=*$/.test(value) &&
  Buffer.from(value, "base64url").length === bytes;

export function readSubscription(value: unknown): Subscription | null {
  const { endpoint, keys } = (value ?? {}) as Partial<Subscription>;
  if (!isEndpoint(endpoint)) return null;
  if (!isSecret(keys?.p256dh, 65) || !isSecret(keys?.auth, 16)) return null;
  return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };
}

export function readDays(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length > MAX_DAYS) return null;
  return value.every((day) => typeof day === "string" && /^\d{4}-\d\d-\d\d$/.test(day))
    ? value
    : null;
}

/** Türkiye'de bugün, "2027-01-04" biçiminde. */
export const todayOf = (now: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);

/** Bugün bildirim gidecekse günü gelmiş metin sayısı, gitmeyecekse 0. */
export function remindCount(days: string[], today: string): number {
  const due = days.filter((day) => day <= today);
  const late = due.map((day) => (Date.parse(today) - Date.parse(day)) / 86_400_000);
  return late.some((count) => REMIND_AFTER.includes(count)) ? due.length : 0;
}
