import { expect, it } from "vitest";
import { isEndpoint, readDays, readSubscription, remindCount, todayOf } from "./reminder-rules";

it("gününde, sonra 1, 3 ve 7 gün gecikince hatırlatır; her gün yazmaz", () => {
  const counts = Array.from({ length: 11 }, (_, i) =>
    remindCount(["2027-01-04"], `2027-01-${String(i + 3).padStart(2, "0")}`),
  );
  expect(counts).toEqual([0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0]);
  expect(remindCount(["2026-12-20", "2027-01-04", "2027-02-01"], "2027-01-04")).toBe(2);
  expect(remindCount([], "2027-01-04")).toBe(0);
});

it("gün Türkiye saatine göre değişir", () => {
  expect(todayOf(new Date("2027-01-03T20:59:00Z"))).toBe("2027-01-03");
  expect(todayOf(new Date("2027-01-03T21:00:00Z"))).toBe("2027-01-04");
});

it("yalnızca tarayıcıların bildirim sunucularını kabul eder", () => {
  expect(isEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
  expect(isEndpoint("https://web.push.apple.com/abc")).toBe(true);
  for (const bad of [
    "http://fcm.googleapis.com/x",
    "https://fcm.googleapis.com.evil.com/x",
    "https://evilgoogle.com/x",
    "https://127.0.0.1/x",
    "https://fcm.googleapis.com:8080/x",
    null,
  ]) {
    expect(isEndpoint(bad)).toBe(false);
  }
});

it("eksik ya da bozuk aboneliği ve günü reddeder", () => {
  const endpoint = "https://fcm.googleapis.com/fcm/send/abc";
  const p256dh = Buffer.alloc(65, 4).toString("base64url");
  const auth = Buffer.alloc(16, 1).toString("base64url");
  expect(readSubscription({ endpoint, expirationTime: null, keys: { p256dh, auth } })).toEqual({
    endpoint,
    keys: { p256dh, auth },
  });
  expect(readSubscription({ endpoint, keys: { p256dh: auth, auth } })).toBeNull();
  expect(readSubscription({ endpoint })).toBeNull();
  expect(readSubscription(null)).toBeNull();
  expect(readDays(["2027-01-04"])).toEqual(["2027-01-04"]);
  expect(readDays(["yarın"])).toBeNull();
  expect(readDays("2027-01-04")).toBeNull();
});
