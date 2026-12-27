"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/app/providers";
import { backend } from "@/lib/client/backend";
import type { StringKey } from "@/lib/i18n";

interface Circle { id: string; owner_id: string; share_day_updates: boolean; family_phone: string | null }
interface Memory { id: number; happened_at: string; kind: string; text_ta: string; text_en: string }
interface Update { day: string; summary_ta: string; summary_en: string }

const KIND_ICON: Record<string, string> = { person: "👤", event: "📅", plan: "🗓", meal: "🍲", activity: "🚶", mood: "🙂", note: "📝" };

export function DayView({ circle, onChange }: { circle: Circle; onChange: () => void }) {
  const { t, lang, user, profile } = useApp();
  const [update, setUpdate] = useState<Update | null>(null);
  const [mems, setMems] = useState<Memory[]>([]);
  const [phone, setPhone] = useState(circle.family_phone ?? "");
  const isOwner = circle.owner_id === user?.id;
  const name = profile?.recipient_name ?? (lang === "ta" ? "பாட்டி" : "Grandma");

  const load = useCallback(async () => {
    const [u, m] = await Promise.all([
      backend().from("day_updates").select("day, summary_ta, summary_en").eq("circle_id", circle.id).order("day", { ascending: false }).limit(1).maybeSingle(),
      backend().from("memories").select("id, happened_at, kind, text_ta, text_en").eq("circle_id", circle.id).order("happened_at", { ascending: false }).limit(20),
    ]);
    setUpdate((u.data as Update) ?? null);
    setMems((m.data as Memory[]) ?? []);
  }, [circle.id]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function setShare(v: boolean) {
    await backend().from("circles").update({ share_day_updates: v }).eq("id", circle.id);
    onChange();
  }
  async function savePhone() {
    await backend().from("circles").update({ family_phone: phone.trim() || null }).eq("id", circle.id);
    onChange();
  }

  const time = (iso: string) => new Date(iso).toLocaleString(lang === "ta" ? "ta-IN" : "en-IN", { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

  return (
    <section className="space-y-3" aria-labelledby="day-title">
      <div>
        <h2 id="day-title" className="text-2xl font-bold">🐝 <span className="text-honey-400">{t("dayTitle", { name })}</span></h2>
        <p className="text-sm text-muted">{t("dayIntro")}</p>
      </div>

      {circle.share_day_updates && update ? (
        <article className="card border-honey-400/50">
          <p className="kicker">{new Date(`${update.day}T12:00:00+05:30`).toLocaleDateString(lang === "ta" ? "ta-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          <p className="mt-2 whitespace-pre-line text-lg leading-relaxed">{lang === "ta" ? update.summary_ta : update.summary_en}</p>
        </article>
      ) : !circle.share_day_updates ? (
        <p className="card text-muted">{t("dayOff")}</p>
      ) : null}

      <details className="card" open={mems.length > 0 && mems.length <= 6}>
        <summary className="cursor-pointer font-semibold">{t("dayRecent")} ({mems.length})</summary>
        {mems.length === 0 ? (
          <p className="mt-2 text-muted">{t("dayNone")}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {mems.map((m) => (
              <li key={m.id} className="flex gap-3">
                <span aria-hidden>{KIND_ICON[m.kind] ?? "•"}</span>
                <span>
                  <span className="block text-sm text-muted">{time(m.happened_at)} · {t(`kind_${m.kind}` as StringKey)}</span>
                  {lang === "ta" ? m.text_ta : m.text_en}
                </span>
              </li>
            ))}
          </ul>
        )}
      </details>

      {isOwner && (
        <div className="card space-y-3">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-5 accent-honey-400" checked={circle.share_day_updates} onChange={(e) => void setShare(e.target.checked)} />
            <span>{t("dayShareToggle", { name })}</span>
          </label>
          <div>
            <label className="label" htmlFor="fphone">{t("familyPhone")}</label>
            <div className="flex gap-2">
              <input id="fphone" className="input" inputMode="tel" value={phone} maxLength={20} placeholder="+91 98xxxxxxx" onChange={(e) => setPhone(e.target.value)} />
              <button className="btn-ghost" onClick={() => void savePhone()}>{t("save")}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
