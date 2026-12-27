// What the Bee page says about the connector, worked out from the `bee_sync` row it writes after
// each pass. Pure functions so the wording rules can be tested without a browser.

export interface SyncRow {
  last_checked_at: string;
  last_status: "ok" | "no_agreement" | "error";
  last_message: string | null;
  last_conversations: number;
  last_moments: number;
  last_notes: number;
  waiting: number;
  last_new_at: string | null;
  watch_interval_sec: number | null;
}

export type SyncState = "never" | "ok" | "waiting" | "stale" | "no_agreement" | "error";

// How long past its own schedule a watching connector may be before the page says it has gone quiet.
const GRACE_SEC = 60;

export function syncState(row: SyncRow | null, nowMs: number): SyncState {
  if (!row) return "never";
  if (row.last_status === "no_agreement") return "no_agreement";
  if (row.last_status === "error") return "error";
  // A one-off run has no schedule, so it can't go "stale"; only a --watch connector can.
  if (row.watch_interval_sec) {
    const sinceSec = (nowMs - Date.parse(row.last_checked_at)) / 1000;
    if (sinceSec > row.watch_interval_sec * 2 + GRACE_SEC) return "stale";
  }
  return row.waiting > 0 ? "waiting" : "ok";
}

// Minutes between checks, when a --watch connector is running and has not gone quiet; otherwise null.
export function listeningEvery(row: SyncRow | null, nowMs: number): number | null {
  if (!row?.watch_interval_sec) return null;
  const s = syncState(row, nowMs);
  return s === "ok" || s === "waiting" ? Math.max(1, Math.round(row.watch_interval_sec / 60)) : null;
}

export type Ago = { unit: "now" | "min" | "hour" | "day"; n: number };

export function agoParts(thenIso: string, nowMs: number): Ago {
  const sec = Math.max(0, (nowMs - Date.parse(thenIso)) / 1000);
  if (sec < 60) return { unit: "now", n: 0 };
  if (sec < 3600) return { unit: "min", n: Math.floor(sec / 60) };
  if (sec < 86400) return { unit: "hour", n: Math.floor(sec / 3600) };
  return { unit: "day", n: Math.floor(sec / 86400) };
}
