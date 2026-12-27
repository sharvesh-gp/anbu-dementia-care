"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { backend } from "@/lib/client/backend";
import { SCENARIOS } from "@/content/scenarios";
import { BeeMoments } from "@/components/BeeMoments";

interface Due { scenario_slug: string; due_at: string; interval_days: number }

export default function Today() {
  return (
    <RequireAuth>
      <TodayInner />
    </RequireAuth>
  );
}

function TodayInner() {
  const { t, pick, profile } = useApp();
  const [due, setDue] = useState<Due[] | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    void backend()
      .from("review_schedule")
      .select("scenario_slug, due_at, interval_days")
      .order("due_at")
      .then((r) => {
        setNow(Date.now());
        setDue((r.data as Due[]) ?? []);
      });
  }, []);

  const practised = new Set((due ?? []).map((d) => d.scenario_slug));
  const dueNow = (due ?? []).filter((d) => new Date(d.due_at).getTime() <= now).map((d) => d.scenario_slug);
  const fresh = [...(profile?.focus_slugs ?? []), ...SCENARIOS.map((s) => s.slug)].filter((s) => !practised.has(s));
  const known = new Set(SCENARIOS.map((s) => s.slug));
  const queue = [...new Set([...dueNow, ...fresh])].filter((slug) => known.has(slug)).slice(0, 3);

  return (
    <div className="space-y-5">
      <Link href="/ask" className="card flex items-center gap-4 border-honey-400/50 hover:bg-white/10">
        <span aria-hidden className="text-4xl">🐝</span>
        <span>
          <span className="block text-xl font-bold text-honey-400">{t("askTitle")}</span>
          <span className="block text-muted">{t("askIntro")}</span>
        </span>
      </Link>
      <BeeMoments />
      <h2 className="pt-2 text-2xl font-bold">{t("todayTitle")}</h2>
      {due === null ? (
        <p className="text-muted">{t("checking")}</p>
      ) : (
        <ol className="space-y-3">
          {queue.map((slug, i) => {
            const s = SCENARIOS.find((x) => x.slug === slug)!;
            return (
              <li key={slug}>
                <Link href={`/practice/${slug}`} className="card flex items-center gap-4 hover:bg-sun-soft">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-honey-400 text-lg font-bold text-on-honey">{i + 1}</span>
                  <span>
                    <span className="block text-lg font-semibold">{pick(s.title)}</span>
                    {dueNow.includes(slug) && <span className="chip mt-1 bg-sun-soft text-clay-dark">{t("dueNow")}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      <Link href="/practice" className="btn-ghost w-full">{t("allScenarios")}</Link>
    </div>
  );
}
