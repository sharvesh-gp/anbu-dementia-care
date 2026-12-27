"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { Assessment } from "@/components/Assessment";
import { backend } from "@/lib/client/backend";
import { WHO5, WHO5_LOW, WHO5_SCALE } from "@/content/assessment";

interface A { kind: "pre" | "post"; knowledge_score: number; confidence_score: number; created_at: string }

export default function ProgressPage() {
  return (
    <RequireAuth>
      <ProgressInner />
    </RequireAuth>
  );
}

function ProgressInner() {
  const { t, pick } = useApp();
  const [stats, setStats] = useState<{ total: number; good: number } | null>(null);
  const [assess, setAssess] = useState<A[]>([]);
  const [postMode, setPostMode] = useState(false);
  const [who, setWho] = useState<number[]>(WHO5.map(() => -1));
  const [whoResult, setWhoResult] = useState<number | null>(null);

  const load = useCallback(async () => {
    const [all, good, a] = await Promise.all([
      backend().from("attempts").select("id", { count: "exact", head: true }).neq("verdict", "unsure"),
      backend().from("attempts").select("id", { count: "exact", head: true }).eq("verdict", "good"),
      backend().from("assessments").select("kind, knowledge_score, confidence_score, created_at").order("created_at"),
    ]);
    setStats({ total: all.count ?? 0, good: good.count ?? 0 });
    setAssess((a.data as A[]) ?? []);
  }, []);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const pre = assess.find((a) => a.kind === "pre");
  const post = [...assess].reverse().find((a) => a.kind === "post");

  async function saveWho() {
    const raw = who.reduce((s, v) => s + v, 0);
    const r = await backend().from("wellbeing_checkins").insert({ who5_raw: raw });
    if (!r.error) setWhoResult(raw);
  }

  if (postMode) return <Assessment kind="post" onDone={() => { setPostMode(false); void load(); }} />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("progressTitle")}</h1>
      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center">
          <p className="text-4xl font-bold text-clay">{stats?.total ?? "–"}</p>
          <p className="text-sm text-muted">{t("sessions")}</p>
        </div>
        <div className="card text-center">
          <p className="text-4xl font-bold text-leaf">{stats && stats.total ? `${Math.round((stats.good / stats.total) * 100)}%` : "–"}</p>
          <p className="text-sm text-muted">{t("goodRate")}</p>
        </div>
      </div>

      <div className="card">
        <table className="w-full text-left">
          <thead><tr><th></th><th className="px-3 text-center">{t("before")}</th><th className="px-3 text-center">{t("after")}</th></tr></thead>
          <tbody>
            <tr><td className="py-1">{t("knowledge")}</td><td className="text-center">{pre?.knowledge_score ?? "–"}</td><td className="text-center">{post?.knowledge_score ?? "–"}</td></tr>
            <tr><td className="py-1">{t("confidence")}</td><td className="text-center">{pre?.confidence_score ?? "–"}</td><td className="text-center">{post?.confidence_score ?? "–"}</td></tr>
          </tbody>
        </table>
        {pre && (stats?.total ?? 0) >= 5 && <button className="btn-ghost mt-3 w-full" onClick={() => setPostMode(true)}>{t("takePostTest")}</button>}
      </div>

      <div className="card space-y-3">
        <h2 className="text-xl font-semibold">{t("wellbeingTitle")}</h2>
        {whoResult === null ? (
          <>
            {WHO5.map((q, i) => (
              <fieldset key={i}>
                <legend className="mb-1">{pick(q)}</legend>
                <select className="input" value={who[i]} onChange={(e) => setWho(who.map((v, j) => (j === i ? Number(e.target.value) : v)))} aria-label={pick(q)}>
                  <option value={-1}>—</option>
                  {WHO5_SCALE.map((s, n) => <option key={n} value={n}>{pick(s)}</option>)}
                </select>
              </fieldset>
            ))}
            <button className="btn-primary w-full" disabled={who.some((v) => v < 0)} onClick={() => void saveWho()}>{t("save")}</button>
          </>
        ) : (
          <p className={`rounded-2xl p-4 text-lg ${whoResult <= WHO5_LOW ? "bg-rose-soft" : "bg-leaf-soft"}`}>
            {t(whoResult <= WHO5_LOW ? "wellbeingLow" : "wellbeingOk")}
          </p>
        )}
      </div>
    </div>
  );
}
