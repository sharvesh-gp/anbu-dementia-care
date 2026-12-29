"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/app/providers";
import { backend } from "@/lib/client/backend";
import { getScenario } from "@/content/scenarios";
import { CODE_LABEL, isHarmful, type Code } from "@/content/rubric";

interface Moment {
  id: number;
  happened_at: string;
  person_line: string;
  caregiver_line: string;
  scenario_slug: string;
  verdict: "good" | "nearly" | "try_again" | "unsure";
  codes: Code[];
}

const TONE = { good: "border-leaf bg-leaf-soft", nearly: "border-sun bg-sun-soft", try_again: "border-clay bg-rose-soft", unsure: "border-line bg-card" };
const BADGE = {
  good: { ta: "அருமை", en: "Well done" },
  nearly: { ta: "நல்ல தொடக்கம்", en: "Nearly" },
  try_again: { ta: "பயிற்சி செய்யலாம்", en: "Worth practising" },
  unsure: { ta: "உறுதியில்லை", en: "Not sure" },
};

export function BeeMoments({ limit = 3 }: { limit?: number }) {
  const { t, pick, lang, profile } = useApp();
  const [items, setItems] = useState<Moment[] | null>(null);

  const load = useCallback(async () => {
    const r = await backend()
      .from("bee_moments")
      .select("id, happened_at, person_line, caregiver_line, scenario_slug, verdict, codes")
      .eq("status", "new")
      .order("happened_at", { ascending: false })
      .limit(limit);
    setItems((r.data as Moment[]) ?? []);
  }, [limit]);
  useEffect(() => {
    void Promise.resolve().then(load);
    // New moments appear by themselves while a --watch connector is running, no reload needed.
    const id = setInterval(() => void load(), 30_000);
    const refresh = () => void load();
    window.addEventListener("anbu:bee-refresh", refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener("anbu:bee-refresh", refresh);
    };
  }, [load]);

  async function setStatus(id: number, status: "practised" | "dismissed") {
    await backend().from("bee_moments").update({ status }).eq("id", id);
    await load();
  }

  const who = profile?.recipient_name ?? (lang === "ta" ? "பாட்டி" : "Grandma");

  return (
    <section className="space-y-3" aria-labelledby="bee-title">
      <div>
        <h2 id="bee-title" className="text-2xl font-bold">🐝 <span className="text-honey-400">{t("beeTitle")}</span></h2>
        <p className="text-sm text-muted">{t("beeIntro")}</p>
      </div>
      {items === null ? null : items.length === 0 ? (
        <div className="card space-y-3 text-muted">
          <p>{t("beeNone")}</p>
          <Link href="/bee" className="btn-primary w-full">🐝 {t("beeConnect")}</Link>
        </div>
      ) : (
        items.map((m) => {
          const s = getScenario(m.scenario_slug);
          const harmful = m.codes.filter(isHarmful);
          return (
            <article key={m.id} className={`card border-2 ${TONE[m.verdict]} space-y-2`}>
              <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-muted">
                <span className="min-w-0">{s ? pick(s.title) : m.scenario_slug}</span>
                <span className="chip shrink-0 bg-night-950/60">{BADGE[m.verdict][lang]}</span>
              </p>
              <p><strong>{who} {t("beeSaid")}:</strong> “{m.person_line}”</p>
              <p><strong>{t("beeYouSaid")}:</strong> “{m.caregiver_line}”</p>
              {harmful.length > 0 && <p className="text-sm"><strong>{t("avoid")}:</strong> {harmful.map((c) => CODE_LABEL[c][lang]).join(" · ")}</p>}
              {s && m.verdict !== "good" && <p className="text-sm">{pick(s.tip)}</p>}
              <div className="flex flex-wrap gap-2">
                {s && (
                  <Link href={`/practice/${s.slug}`} className="btn-primary min-h-11 flex-1 px-4 text-sm" onClick={() => void setStatus(m.id, "practised")}>
                    {t("beePractise")}
                  </Link>
                )}
                <button className="btn-ghost min-h-11 px-4 text-sm" onClick={() => void setStatus(m.id, "dismissed")}>{t("beeDismiss")}</button>
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
