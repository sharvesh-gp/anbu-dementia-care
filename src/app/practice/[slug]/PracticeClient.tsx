"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../../providers";
import { RequireAuth } from "@/components/Shell";
import { getScenario, SCENARIOS } from "@/content/scenarios";
import { api } from "@/lib/client/backend";
import { startRecording, type Recorder } from "@/lib/client/transcribe";
import type { Feedback } from "@/lib/grading/verdict";
import { AUDIO } from "@/content/audio-manifest";

interface GradeResponse {
  verdict: "good" | "nearly" | "try_again" | "unsure";
  feedback: Feedback;
  nextReviewDays: number;
  error?: string;
}

const TONE = {
  good: "bg-leaf-soft border-leaf",
  nearly: "bg-sun-soft border-sun",
  try_again: "bg-rose-soft border-clay",
  unsure: "bg-card border-line",
} as const;

export function PracticeClient({ slug }: { slug: string }) {
  return (
    <RequireAuth>
      <Practice slug={slug} />
    </RequireAuth>
  );
}

function AudioButton({ src, label }: { src?: string; label: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  if (!src) return null;
  return (
    <>
      <audio ref={ref} src={src} preload="none" />
      <button className="btn-ghost" onClick={() => { const a = ref.current; if (a) { a.currentTime = 0; void a.play(); } }}>
        <span aria-hidden>🔊</span> {label}
      </button>
    </>
  );
}

function Practice({ slug }: { slug: string }) {
  const { t, pick, lang, profile } = useApp();
  const scenario = getScenario(slug);
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GradeResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [share, setShare] = useState(false);
  const recorder = useRef<Recorder | null>(null);

  useEffect(() => () => void recorder.current?.stop(), []);

  if (!scenario) return <p>404</p>;
  const name = profile?.recipient_name ?? (lang === "ta" ? "பாட்டி" : "Grandma");
  const audio = AUDIO[scenario.slug]?.[lang];
  const idx = SCENARIOS.findIndex((s) => s.slug === scenario.slug);
  const next = SCENARIOS[(idx + 1) % SCENARIOS.length];

  async function grade(body: { mode: "voice" | "tap" | "text"; reply?: string; tapId?: string }) {
    setBusy(true);
    setNotice(null);
    const res = await api<GradeResponse>("/api/grade", {
      method: "POST",
      body: JSON.stringify({ scenario: scenario!.slug, lang, shareForReview: share, ...body }),
    });
    setBusy(false);
    if (!res.ok) return setNotice(res.status === 429 ? t("errorLimit") : t("errorGeneric"));
    setResult(res.data);
  }

  async function toggleMic() {
    if (recording) {
      setRecording(false);
      const final = (await recorder.current?.stop()) ?? text;
      recorder.current = null;
      setText(final);
      if (final.trim()) await grade({ mode: "voice", reply: final });
      return;
    }
    setText("");
    setResult(null);
    const r = await startRecording(lang, setText, (e) =>
      setNotice(e === "mic_denied" ? t("micDenied") : e === "daily_limit" ? t("errorLimit") : t("errorGeneric")),
    );
    if (r) {
      recorder.current = r;
      setRecording(true);
    }
  }

  return (
    <div className="space-y-5">
      <p className="chip bg-sun-soft text-clay-dark">● {t("practiceOnly")}</p>
      <h1 className="text-2xl font-bold">{pick(scenario.title)}</h1>
      <p className="text-lg">{pick(scenario.situation)}</p>

      <figure className="card border-2 border-sun">
        <figcaption className="mb-2 text-sm font-semibold text-muted">{name} {t("personSays")}:</figcaption>
        <blockquote className="text-2xl font-semibold leading-relaxed">“{pick(scenario.personLine)}”</blockquote>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <AudioButton src={audio?.person} label={t("listen")} />
          {!audio?.person && lang === "ta" && <span className="text-sm text-muted">{t("noAudioTa")}</span>}
        </div>
      </figure>

      {!result && (
        <section className="space-y-4">
          <button className={`w-full ${recording ? "btn-help" : "btn-primary"} min-h-16 text-lg`} onClick={() => void toggleMic()} disabled={busy} aria-pressed={recording}>
            <span aria-hidden>{recording ? "■" : "🎙"}</span> {recording ? t("stopRecording") : t("answerByVoice")}
          </button>
          {(recording || text) && (
            <p className="card min-h-16 text-lg" aria-live="polite">{text || t("listening")}</p>
          )}
          <details className="card">
            <summary className="cursor-pointer font-semibold">{t("orType")}</summary>
            <textarea className="input mt-3 min-h-28" value={text} maxLength={1000} onChange={(e) => setText(e.target.value)} />
            <button className="btn-primary mt-2 w-full" disabled={busy || text.trim().length < 3} onClick={() => void grade({ mode: "text", reply: text })}>{t("check")}</button>
          </details>
          <div className="card space-y-2">
            <p className="font-semibold">{t("orTap")}</p>
            {scenario.taps.map((o) => (
              <button key={o.id} className="w-full rounded-2xl border border-line p-3 text-left hover:bg-sun-soft" disabled={busy} onClick={() => void grade({ mode: "tap", tapId: o.id })}>
                {pick(o.text)}
              </button>
            ))}
          </div>
          <label className="flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" className="mt-1 size-5" checked={share} onChange={(e) => setShare(e.target.checked)} />
            {t("shareUnclear")}
          </label>
        </section>
      )}

      {notice && <p role="alert" className="rounded-2xl bg-rose-soft p-3 text-clay-dark">{notice}</p>}

      {result && (
        <section className={`card border-2 ${TONE[result.verdict]} space-y-3`} aria-live="polite">
          <h2 className="text-2xl font-bold">{result.feedback.headline}</h2>
          {result.feedback.used.length > 0 && (
            <p><strong>{t("youUsed")}:</strong> {result.feedback.used.join(" · ")}</p>
          )}
          {result.feedback.harmful.length > 0 && (
            <p><strong>{t("avoid")}:</strong> {result.feedback.harmful.join(" · ")}</p>
          )}
          {result.verdict !== "good" && result.verdict !== "unsure" && result.feedback.missing.length > 0 && (
            <p><strong>{t("tryAdding")}:</strong> {result.feedback.missing.join(" · ")}</p>
          )}
          {result.verdict !== "unsure" && <p className="text-lg">{result.feedback.tip}</p>}
          <div className="rounded-2xl bg-night-950/60 p-4">
            <p className="text-sm font-semibold text-muted">{t("aGoodReply")}:</p>
            <p className="text-lg">“{result.feedback.modelReply}”</p>
            <div className="mt-2"><AudioButton src={audio?.model} label={t("listen")} /></div>
          </div>
          {result.verdict !== "unsure" && <p className="text-sm text-muted">{t("nextReview", { n: result.nextReviewDays })}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={() => { setResult(null); setText(""); }}>{t("tryAgain")}</button>
            <Link className="btn-primary" href={`/practice/${next.slug}`} onClick={() => { setResult(null); setText(""); }}>{t("nextScenario")}</Link>
          </div>
        </section>
      )}

      {scenario.review.status === "draft" && <p className="text-center text-sm text-muted">{t("draftContent")}</p>}
    </div>
  );
}
