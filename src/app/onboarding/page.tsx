"use client";
import { useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { Assessment } from "@/components/Assessment";
import { backend } from "@/lib/client/backend";
import { SCENARIOS } from "@/content/scenarios";

const RELS = ["parent", "spouse", "grandparent", "in_law", "other"] as const;

export default function Onboarding() {
  return (
    <RequireAuth>
      <OnboardingInner />
    </RequireAuth>
  );
}

function OnboardingInner() {
  const { t, pick, lang, user, profile, refresh } = useApp();
  const [step, setStep] = useState<"about" | "test">(profile ? "test" : "about");
  const [recipient, setRecipient] = useState(profile?.recipient_name ?? (lang === "ta" ? "பாட்டி" : "Grandma"));
  const [rel, setRel] = useState<(typeof RELS)[number]>("parent");
  const [focus, setFocus] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function saveAbout() {
    const res = await backend().from("profiles").upsert(
      {
        id: user!.id,
        display_name: (user!.name || user!.email.split("@")[0]).slice(0, 60),
        locale: lang,
        recipient_name: recipient.trim().slice(0, 40) || "Grandma",
        relationship: rel,
        focus_slugs: focus,
      },
      { onConflict: "id" },
    );
    if (res.error) return setError(t("errorGeneric"));
    await refresh();
    setStep("test");
  }

  async function finish() {
    await backend().from("profiles").update({ onboarded: true }).eq("id", user!.id);
    await refresh();
    location.replace("/today");
  }

  if (step === "test") return <Assessment kind="pre" onDone={() => void finish()} />;

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("onboardTitle")}</h1>
      <div className="card space-y-4">
        <div>
          <label className="label" htmlFor="recipient">{t("recipientName")}</label>
          <input id="recipient" className="input" value={recipient} onChange={(e) => setRecipient(e.target.value)} maxLength={40} />
        </div>
        <div>
          <span className="label">{t("relationship")}</span>
          <div className="flex flex-wrap gap-2">
            {RELS.map((r) => (
              <button key={r} type="button" aria-pressed={rel === r} className={rel === r ? "btn-primary" : "btn-ghost"} onClick={() => setRel(r)}>
                {t(`rel_${r}`)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <p className="label">{t("pickFocus")}</p>
        <div className="space-y-2">
          {SCENARIOS.map((s) => {
            const on = focus.includes(s.slug);
            return (
              <button key={s.slug} type="button" aria-pressed={on}
                className={`w-full rounded-2xl border p-3 text-left ${on ? "border-clay bg-sun-soft" : "border-line"}`}
                onClick={() => setFocus(on ? focus.filter((f) => f !== s.slug) : focus.length < 3 ? [...focus, s.slug] : focus)}>
                {pick(s.title)}
              </button>
            );
          })}
        </div>
      </div>
      {error && <p role="alert" className="text-clay-dark">{error}</p>}
      <button className="btn-primary w-full" onClick={() => void saveAbout()}>{t("continue")}</button>
    </div>
  );
}
