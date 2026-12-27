"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/app/providers";
import { backend } from "@/lib/client/backend";
import { agoParts, listeningEvery, syncState, type Ago, type SyncRow } from "@/lib/bee/sync";

// Shows when Anbu last checked the caregiver's Bee. The connector writes the row after each pass;
// this only reads it, and refreshes every 30 seconds.
export function BeeSync() {
  const { t } = useApp();
  const [row, setRow] = useState<SyncRow | null | undefined>(undefined);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(async () => {
    const r = await backend().from("bee_sync").select("*").maybeSingle();
    setRow((r.data as SyncRow) ?? null);
    setNow(Date.now());
  }, []);
  useEffect(() => {
    void Promise.resolve().then(load);
    const id = setInterval(() => void load(), 30_000);
    return () => clearInterval(id);
  }, [load]);

  if (row === undefined) return null;
  const state = syncState(row, now);
  const ago = (iso: string) => {
    const a: Ago = agoParts(iso, now);
    return a.unit === "now" ? t("beeAgoNow") : t(a.unit === "min" ? "beeAgoMin" : a.unit === "hour" ? "beeAgoHour" : "beeAgoDay", { n: a.n });
  };
  const every = listeningEvery(row, now);
  const tone = state === "ok" ? "border-leaf/50" : state === "waiting" ? "border-sun/60" : state === "never" ? "border-line" : "border-rose/60";
  const icon = state === "ok" ? "✓" : state === "waiting" ? "…" : state === "never" ? "·" : "!";

  return (
    <section className={`card space-y-1 ${tone}`} aria-labelledby="sync-title" aria-live="polite">
      <h2 id="sync-title" className="text-sm font-bold uppercase tracking-wide text-muted">{t("beeSyncTitle")}</h2>
      <p>
        <span aria-hidden className="mr-1">{icon}</span>
        {state === "never" && t("beeSyncNever")}
        {state === "no_agreement" && t("beeSyncNoAgreement")}
        {state === "error" && t("beeSyncError", { msg: row?.last_message ?? "" })}
        {state === "stale" && row && t("beeSyncStale", { when: ago(row.last_checked_at) })}
        {state === "waiting" && row && t("beeSyncWaiting", { n: row.waiting })}
        {state === "ok" && row && t("beeSyncOk", { when: ago(row.last_checked_at) })}
      </p>
      {every !== null && <p className="text-sm text-leaf">🐝 {t("beeSyncListening", { n: every })}</p>}
      {row && state !== "never" && (
        <p className="text-sm text-muted">
          {t("beeSyncLastPass", { c: row.last_conversations, m: row.last_moments, k: row.last_notes })}
          {row.last_new_at && ` ${t("beeSyncLastNew", { when: ago(row.last_new_at) })}`}
        </p>
      )}
    </section>
  );
}
