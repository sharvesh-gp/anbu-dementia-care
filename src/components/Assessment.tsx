"use client";
import { useState } from "react";
import { useApp } from "@/app/providers";
import { backend } from "@/lib/client/backend";
import { CONFIDENCE, KNOWLEDGE } from "@/content/assessment";

export function Assessment({ kind, onDone }: { kind: "pre" | "post"; onDone: () => void }) {
  const { t, pick } = useApp();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [conf, setConf] = useState<number[]>(CONFIDENCE.map(() => 0));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete = KNOWLEDGE.every((k) => answers[k.id]) && conf.every((c) => c > 0);

  async function save() {
    setBusy(true);
    const knowledge = KNOWLEDGE.filter((k) => k.options.find((o) => o.id === answers[k.id])?.correct).length;
    const res = await backend()
      .from("assessments")
      .insert({ kind, knowledge_score: knowledge, confidence_score: conf.reduce((a, b) => a + b, 0), answers: { knowledge: answers, confidence: conf } });
    setBusy(false);
    if (res.error) return setError(t("errorGeneric"));
    onDone();
  }

  return (
    <div className="space-y-5">
      <div className="card bg-sun-soft">
        <h2 className="text-2xl font-bold">{t(kind === "pre" ? "preTestTitle" : "postTestTitle")}</h2>
        <p className="mt-1">{t("testIntro")}</p>
      </div>
      {KNOWLEDGE.map((k, i) => (
        <fieldset key={k.id} className="card">
          <legend className="mb-2 font-semibold">
            {i + 1}. {pick(k.prompt)} <span className="block text-sm font-normal text-muted">{t("whatWouldYouSay")}</span>
          </legend>
          <div className="space-y-2">
            {k.options.map((o) => (
              <label key={o.id} className={`flex cursor-pointer gap-3 rounded-2xl border p-3 ${answers[k.id] === o.id ? "border-clay bg-sun-soft" : "border-line"}`}>
                <input type="radio" name={k.id} className="mt-1 size-5" checked={answers[k.id] === o.id} onChange={() => setAnswers({ ...answers, [k.id]: o.id })} />
                <span>{pick(o.text)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset className="card">
        <legend className="mb-3 font-semibold">{t("confidenceTitle")}</legend>
        {CONFIDENCE.map((c, i) => (
          <div key={i} className="mb-4">
            <p className="mb-2">{pick(c)}</p>
            <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={pick(c)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={conf[i] === n}
                  className={conf[i] === n ? "btn-primary" : "btn-ghost"}
                  onClick={() => setConf(conf.map((v, j) => (j === i ? n : v)))}>{n}</button>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      {error && <p role="alert" className="text-clay-dark">{error}</p>}
      <button className="btn-primary w-full" disabled={!complete || busy} onClick={() => void save()}>{t("save")}</button>
    </div>
  );
}
