"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { backend } from "@/lib/client/backend";
import { DayView } from "@/components/DayView";

interface Circle { id: string; name: string; join_code: string; owner_id: string; share_day_updates: boolean; family_phone: string | null }
interface Member { user_id: string; member_name: string; role: string }
interface Note { id: number; author_name: string; author_id: string; kind: "worked" | "didnt" | "info"; body: string; created_at: string }

const KIND_STYLE = { worked: "bg-leaf-soft", didnt: "bg-rose-soft", info: "bg-sun-soft" } as const;

export default function CirclePage() {
  return (
    <RequireAuth>
      <CircleInner />
    </RequireAuth>
  );
}

function CircleInner() {
  const { t, user, profile } = useApp();
  const [circle, setCircle] = useState<Circle | null | undefined>(undefined);
  const [members, setMembers] = useState<Member[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [code, setCode] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<Note["kind"]>("worked");
  const [error, setError] = useState<string | null>(null);
  const myName = profile?.display_name ?? user?.name ?? "";

  const load = useCallback(async () => {
    const c = await backend().from("circles").select("id, name, join_code, owner_id, share_day_updates, family_phone").limit(1).maybeSingle();
    setCircle((c.data as Circle) ?? null);
    if (!c.data) return;
    const [m, n] = await Promise.all([
      backend().from("circle_members").select("user_id, member_name, role").eq("circle_id", c.data.id),
      backend().from("circle_notes").select("*").eq("circle_id", c.data.id).order("created_at", { ascending: false }).limit(50),
    ]);
    setMembers((m.data as Member[]) ?? []);
    setNotes((n.data as Note[]) ?? []);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function create() {
    const name = `${profile?.recipient_name ?? "Grandma"} — ${myName}`.slice(0, 60);
    const r = await backend().rpc("create_circle", { p_name: name, p_member_name: myName });
    if (r.error) return setError(t("errorGeneric"));
    await load();
  }
  async function join() {
    const r = await backend().rpc("join_circle", { p_code: code, p_member_name: myName });
    if (r.error || !r.data) return setError(t("errorGeneric"));
    await load();
  }
  async function addNote() {
    if (!circle || !body.trim()) return;
    const r = await backend().from("circle_notes").insert({ circle_id: circle.id, author_name: myName, kind, body: body.trim().slice(0, 500) });
    if (r.error) return setError(t("errorGeneric"));
    setBody("");
    await load();
  }
  async function remove(id: number) {
    await backend().from("circle_notes").delete().eq("id", id);
    await load();
  }

  if (circle === undefined) return <p className="text-muted">{t("checking")}</p>;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("circleTitle")}</h1>
      <p>{t("circleIntro")}</p>
      {error && <p role="alert" className="text-clay-dark">{error}</p>}

      {!circle ? (
        <div className="card space-y-3">
          <button className="btn-primary w-full" onClick={() => void create()}>{t("createCircle")}</button>
          <div className="flex gap-2">
            <input className="input" placeholder={t("inviteCode")} value={code} onChange={(e) => setCode(e.target.value)} maxLength={12} aria-label={t("inviteCode")} />
            <button className="btn-ghost" onClick={() => void join()}>{t("joinCircle")}</button>
          </div>
        </div>
      ) : (
        <>
          <DayView circle={circle} onChange={() => void load()} />
          <div className="card">
            <h2 className="text-xl font-semibold">{circle.name}</h2>
            <p className="mt-2 text-sm text-muted">{t("shareCode")}</p>
            <p className="mt-1 font-mono text-3xl tracking-widest text-clay">{circle.join_code}</p>
            <p className="mt-3 text-sm font-semibold text-muted">{t("members")}</p>
            <p>{members.map((m) => m.member_name).join(" · ")}</p>
          </div>
          <div className="card space-y-3">
            <div className="flex flex-wrap gap-2">
              {(["worked", "didnt", "info"] as const).map((k) => (
                <button key={k} aria-pressed={kind === k} className={kind === k ? "btn-primary" : "btn-ghost"} onClick={() => setKind(k)}>
                  {t(k === "worked" ? "whatWorked" : k === "didnt" ? "whatDidnt" : "info")}
                </button>
              ))}
            </div>
            <textarea className="input min-h-24" value={body} maxLength={500} placeholder={t("notePlaceholder")} onChange={(e) => setBody(e.target.value)} />
            <button className="btn-primary w-full" disabled={!body.trim()} onClick={() => void addNote()}>{t("addNote")}</button>
          </div>
          <ul className="space-y-2">
            {notes.map((n) => (
              <li key={n.id} className={`card ${KIND_STYLE[n.kind]}`}>
                <p className="text-lg">{n.body}</p>
                <p className="mt-1 text-sm text-muted">
                  {n.author_name} · {new Date(n.created_at).toLocaleDateString()}
                  {n.author_id === user?.id && (
                    <button className="ml-3 underline" onClick={() => void remove(n.id)} aria-label="delete">×</button>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
