import { describe, expect, it } from "vitest";
import { agoParts, listeningEvery, syncState, type SyncRow } from "@/lib/bee/sync";
import { syncFailure } from "../../connector/bee-connector";
import { STRINGS } from "@/lib/i18n";

const NOW = Date.parse("2026-12-26T12:00:00Z");
const iso = (secAgo: number) => new Date(NOW - secAgo * 1000).toISOString();
const row = (o: Partial<SyncRow> = {}): SyncRow => ({
  last_checked_at: iso(30), last_status: "ok", last_message: null, last_conversations: 0, last_moments: 0,
  last_notes: 0, waiting: 0, last_new_at: null, watch_interval_sec: null, ...o,
});

describe("Bee sync panel state", () => {
  it("says never when the connector has not run", () => expect(syncState(null, NOW)).toBe("never"));
  it("says ok after a good pass", () => expect(syncState(row(), NOW)).toBe("ok"));
  it("says waiting while a conversation is still being captured", () => expect(syncState(row({ waiting: 2 }), NOW)).toBe("waiting"));
  it("reports a stopped agreement and an error ahead of anything else", () => {
    expect(syncState(row({ last_status: "no_agreement", waiting: 3 }), NOW)).toBe("no_agreement");
    expect(syncState(row({ last_status: "error" }), NOW)).toBe("error");
  });
  it("a one-off run never goes stale, however old", () => {
    expect(syncState(row({ last_checked_at: iso(10 * 86400) }), NOW)).toBe("ok");
  });
  it("a watching connector goes stale after two missed checks plus a minute", () => {
    const watching = (ago: number) => row({ watch_interval_sec: 300, last_checked_at: iso(ago) });
    expect(syncState(watching(300), NOW)).toBe("ok");
    expect(syncState(watching(660), NOW)).toBe("ok"); // 2 x 300 + 60 exactly: not yet stale
    expect(syncState(watching(661), NOW)).toBe("stale");
  });
  it("splits an age into now, minutes, hours and days", () => {
    expect(agoParts(iso(20), NOW)).toEqual({ unit: "now", n: 0 });
    expect(agoParts(iso(5 * 60 + 5), NOW)).toEqual({ unit: "min", n: 5 });
    expect(agoParts(iso(3 * 3600), NOW)).toEqual({ unit: "hour", n: 3 });
    expect(agoParts(iso(2 * 86400), NOW)).toEqual({ unit: "day", n: 2 });
    expect(agoParts(new Date(NOW + 5000).toISOString(), NOW)).toEqual({ unit: "now", n: 0 }); // clock skew
  });
});

describe("what a failed pass tells the app", () => {
  it("uses fixed wording and never quotes the error text", () => {
    const leaky = new Error('Unexpected token \'K\', "Keychain n" is not valid JSON, and the transcript said I love you');
    const r = syncFailure(leaky);
    expect(r.last_status).toBe("error");
    expect(r.last_message).not.toMatch(/Keychain|transcript|love/);
    expect(r.last_message.length).toBeLessThanOrEqual(200);
  });
  it("recognises the known cases", () => {
    expect(syncFailure(new Error("No household agreement. Open Anbu"))).toMatchObject({ last_status: "no_agreement" });
    expect(syncFailure(new Error("Bee CLI is not logged in. Run `bee login`"))).toMatchObject({ last_status: "error", last_message: "Bee CLI is not logged in" });
    expect(syncFailure(new Error("Anbu sign-in failed: nope"))).toMatchObject({ last_message: "Could not sign in to Anbu" });
  });
});

describe("Bee sync strings", () => {
  it("every beeSync / beeAgo string has Tamil and English, with matching placeholders", () => {
    const keys = Object.keys(STRINGS).filter((k) => k.startsWith("beeSync") || k.startsWith("beeAgo"));
    expect(keys.length).toBeGreaterThanOrEqual(12);
    for (const k of keys) {
      const s = (STRINGS as Record<string, { ta: string; en: string }>)[k];
      expect(s.ta.length, k).toBeGreaterThan(0);
      expect(s.en.length, k).toBeGreaterThan(0);
      const holes = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join(",");
      expect(holes(s.ta), k).toBe(holes(s.en));
    }
  });
});

describe("listening line", () => {
  const now = Date.parse("2026-12-26T10:00:00Z");
  const at = (secAgo: number) => new Date(now - secAgo * 1000).toISOString();
  it("shows the interval in minutes while a --watch connector is checking in", () => {
    expect(listeningEvery(row({ watch_interval_sec: 300, last_checked_at: at(100) }), now)).toBe(5);
    expect(listeningEvery(row({ watch_interval_sec: 30, last_checked_at: at(10) }), now)).toBe(1);
    expect(listeningEvery(row({ watch_interval_sec: 300, waiting: 1, last_checked_at: at(100) }), now)).toBe(5);
  });
  it("is off for a one-off run, a quiet connector, and a failed pass", () => {
    expect(listeningEvery(row({ watch_interval_sec: null, last_checked_at: at(10) }), now)).toBeNull();
    expect(listeningEvery(row({ watch_interval_sec: 60, last_checked_at: at(3600) }), now)).toBeNull();
    expect(listeningEvery(row({ watch_interval_sec: 60, last_status: "error", last_checked_at: at(10) }), now)).toBeNull();
    expect(listeningEvery(null, now)).toBeNull();
  });
});
