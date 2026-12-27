"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { backend } from "@/lib/client/backend";
import { getScenario } from "@/content/scenarios";

interface Org { id: string; name: string }
interface Membership { org_id: string; role: "trainer" | "member" }
interface Consent { org_id: string; share_progress: boolean; share_unclear_answers: boolean; revoked_at: string | null }
interface Summary {
  members: number; suppressed: boolean; active_7d?: number; attempts?: number; good_rate?: number | null;
  paired_n?: number; knowledge_pre?: number | null; knowledge_post?: number | null;
  confidence_pre?: number | null; confidence_post?: number | null;
  weak_scenarios?: { slug: string; fails: number; total: number }[];
}
interface QueueItem { id: number; scenario_slug: string; lang: "ta" | "en"; transcript: string | null; created_at: string; owner_id: string }

export default function GroupPage() {
  return (
    <RequireAuth>
      <GroupInner />
    </RequireAuth>
  );
}

function GroupInner() {
  const { t, pick, user } = useApp();
  const [orgs, setOrgs] = useState<(Org & Membership)[] | null>(null);
  const [consents, setConsents] = useState<Consent[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [m, o, c] = await Promise.all([
      backend().from("org_members").select("org_id, role").eq("user_id", user!.id),
      backend().from("orgs").select("id, name"),
      backend().from("org_consents").select("*").eq("user_id", user!.id),
    ]);
    const names = new Map(((o.data as Org[]) ?? []).map((x) => [x.id, x.name]));
    setOrgs(((m.data as Membership[]) ?? []).map((x) => ({ ...x, id: x.org_id, name: names.get(x.org_id) ?? "" })));
    setConsents((c.data as Consent[]) ?? []);
  }, [user]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function join() {
    const r = await backend().rpc("join_org", { p_code: code });
    if (r.error || !r.data) return setError(t("errorGeneric"));
    setCode("");
    await load();
  }

  async function setConsent(orgId: string, patch: Partial<Consent>) {
    const existing = consents.find((c) => c.org_id === orgId);
    const res = existing
      ? await backend().from("org_consents").update({ ...patch, revoked_at: null }).eq("org_id", orgId).eq("user_id", user!.id)
      : await backend().from("org_consents").insert({ org_id: orgId, share_progress: false, share_unclear_answers: false, ...patch });
    if (res.error) setError(t("errorGeneric"));
    await load();
  }
  async function revoke(orgId: string) {
    await backend().from("org_consents").update({ share_progress: false, share_unclear_answers: false, revoked_at: new Date().toISOString() }).eq("org_id", orgId).eq("user_id", user!.id);
    await load();
  }

  if (!orgs) return <p className="text-muted">{t("checking")}</p>;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("groupTitle")}</h1>
      {error && <p role="alert" className="text-clay-dark">{error}</p>}
      <div className="card flex gap-2">
        <input className="input" placeholder={t("inviteCode")} aria-label={t("inviteCode")} value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} />
        <button className="btn-primary" onClick={() => void join()}>{t("joinGroup")}</button>
      </div>

      {orgs.map((o) =>
        o.role === "trainer" ? (
          <TrainerView key={o.id} org={o} />
        ) : (
          <div key={o.id} className="card space-y-3">
            <h2 className="text-xl font-semibold">{o.name}</h2>
            {(["share_progress", "share_unclear_answers"] as const).map((k) => {
              const c = consents.find((x) => x.org_id === o.id);
              const on = !!c && !c.revoked_at && c[k];
              return (
                <label key={k} className="flex items-start gap-3">
                  <input type="checkbox" className="mt-1 size-5" checked={on} onChange={(e) => void setConsent(o.id, { [k]: e.target.checked })} />
                  <span>{t(k === "share_progress" ? "shareProgress" : "shareUnclear")}</span>
                </label>
              );
            })}
            <p className="text-sm text-muted">{t("consentNote")}</p>
            <button className="btn-ghost" onClick={() => void revoke(o.id)}>{t("stopSharing")}</button>
          </div>
        ),
      )}
    </div>
  );

  function TrainerView({ org }: { org: Org }) {
    const [summary, setSummary] = useState<Summary | null>(null);
    const [queue, setQueue] = useState<QueueItem[]>([]);
    const refresh = useCallback(async () => {
      const [s, q, done] = await Promise.all([
        backend().rpc("org_summary", { p_org: org.id }),
        backend().from("attempts").select("id, scenario_slug, lang, transcript, created_at, owner_id").neq("owner_id", user!.id).order("created_at", { ascending: false }).limit(30),
        backend().from("trainer_reviews").select("attempt_id").eq("trainer_id", user!.id),
      ]);
      setSummary((s.data as Summary) ?? null);
      const reviewed = new Set(((done.data as { attempt_id: number }[]) ?? []).map((d) => d.attempt_id));
      setQueue(((q.data as QueueItem[]) ?? []).filter((x) => !reviewed.has(x.id)));
    }, [org.id]);
    useEffect(() => {
      void Promise.resolve().then(refresh);
    }, [refresh]);

    async function review(id: number, verdict: "good" | "nearly" | "try_again") {
      await backend().from("trainer_reviews").insert({ attempt_id: id, verdict });
      await refresh();
    }

    return (
      <div className="card space-y-4 border-2 border-leaf">
        <h2 className="text-xl font-semibold">{org.name} · {t("trainerDashboard")}</h2>
        {!summary ? null : summary.suppressed ? (
          <p className="text-muted">{t("suppressed")} ({summary.members})</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 text-center">
            <Stat label={t("members")} value={summary.members} />
            <Stat label={t("sessions")} value={summary.attempts ?? 0} />
            <Stat label={`${t("knowledge")} (${t("before")} → ${t("after")})`} value={`${summary.knowledge_pre ?? "–"} → ${summary.knowledge_post ?? "–"}`} />
            <Stat label={`${t("confidence")} (${t("before")} → ${t("after")})`} value={`${summary.confidence_pre ?? "–"} → ${summary.confidence_post ?? "–"}`} />
            <p className="col-span-2 text-sm text-muted">n = {summary.paired_n ?? 0}</p>
            {(summary.weak_scenarios ?? []).slice(0, 3).map((w) => (
              <p key={w.slug} className="col-span-2 text-left">{pick(getScenario(w.slug)?.title ?? { ta: w.slug, en: w.slug })}: {w.fails}/{w.total}</p>
            ))}
          </div>
        )}
        <div>
          <h3 className="font-semibold">{t("reviewQueue")}</h3>
          {queue.length === 0 ? (
            <p className="text-muted">{t("reviewEmpty")}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {queue.map((q) => (
                <li key={q.id} className="rounded-2xl border border-line p-3">
                  <p className="text-sm text-muted">{pick(getScenario(q.scenario_slug)?.title ?? { ta: q.scenario_slug, en: q.scenario_slug })}</p>
                  <p className="text-lg">“{q.transcript ?? "—"}”</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <button className="btn-ghost" onClick={() => void review(q.id, "good")}>✓</button>
                    <button className="btn-ghost" onClick={() => void review(q.id, "nearly")}>~</button>
                    <button className="btn-ghost" onClick={() => void review(q.id, "try_again")}>✗</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-leaf-soft p-3">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}
