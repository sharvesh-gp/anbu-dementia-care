"use client";
import { useRef, useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { BeeMark } from "@/components/BeeMark";
import { accessToken, api } from "@/lib/client/backend";
import { startRecording, type Recorder } from "@/lib/client/transcribe";

interface AskResponse {
  answer: string;
  found: boolean;
  safety: "medicine" | "money" | "emergency" | null;
  sources: { id: number; happened_at: string; text: string }[];
  familyPhone: string | null;
  error?: string;
}

export default function AskPage() {
  return (
    <RequireAuth>
      <Ask />
    </RequireAuth>
  );
}

function Ask() {
  const { t, lang } = useApp();
  const [question, setQuestion] = useState("");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<AskResponse | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const recorder = useRef<Recorder | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  async function speak(text: string) {
    if (lang === "ta") {
      // Polly has no Tamil voice: use the device's Tamil voice (on-device, nothing is sent).
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "ta-IN";
      u.rate = 0.9;
      const ta = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("ta"));
      if (ta) u.voice = ta;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      return;
    }
    const token = await accessToken();
    const r = await fetch("/api/speak", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ text }) });
    if (!r.ok) return;
    const url = URL.createObjectURL(await r.blob());
    audio.current?.pause();
    audio.current = new Audio(url);
    void audio.current.play();
  }

  async function ask(q: string) {
    if (!q.trim()) return;
    setBusy(true);
    setNotice(null);
    const r = await api<AskResponse>("/api/ask", { method: "POST", body: JSON.stringify({ question: q, lang }) });
    setBusy(false);
    if (!r.ok) return setNotice(r.status === 429 ? t("errorLimit") : t("errorGeneric"));
    setRes(r.data);
    void speak(r.data.answer);
  }

  async function toggleMic() {
    if (recording) {
      setRecording(false);
      const final = (await recorder.current?.stop()) ?? question;
      recorder.current = null;
      setQuestion(final);
      await ask(final);
      return;
    }
    setRes(null);
    setQuestion("");
    const r = await startRecording(lang, setQuestion, (e) => setNotice(e === "mic_denied" ? t("micDenied") : t("errorGeneric")));
    if (r) {
      recorder.current = r;
      setRecording(true);
    }
  }

  const when = (iso: string) =>
    new Date(iso).toLocaleString(lang === "ta" ? "ta-IN" : "en-IN", { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

  return (
    <div className="space-y-6">
      <section className="honeycomb relative rounded-3xl pt-2 text-center">
        <BeeMark className="mx-auto size-16" float />
        <h1 className="mt-2 text-3xl font-extrabold text-glow text-honey-400">{t("askTitle")}</h1>
        <p className="mt-1 text-lg text-muted">{t("askIntro")}</p>
      </section>

      <button
        className={`mx-auto flex size-44 flex-col items-center justify-center rounded-full text-xl font-bold shadow-[0_0_60px_-10px_rgb(255_200_61/0.8)] ${recording ? "bg-leaf text-on-honey" : "bg-honey-400 text-on-honey"}`}
        onClick={() => void toggleMic()}
        disabled={busy}
        aria-pressed={recording}
      >
        <span aria-hidden className="text-5xl">{recording ? "■" : "🎙"}</span>
        <span className="mt-1 px-4 leading-tight">{recording ? t("stopRecording") : t("askHold")}</span>
      </button>
      {(recording || question) && <p className="card text-center text-xl" aria-live="polite">{question || t("listening")}</p>}

      {!res && (
        <div className="grid grid-cols-2 gap-2">
          {(["askQ1", "askQ2", "askQ3", "askQ4"] as const).map((k) => (
            <button key={k} className="btn-ghost min-h-14 rounded-2xl px-3 text-base" disabled={busy} onClick={() => { setQuestion(t(k)); void ask(t(k)); }}>
              {t(k)}
            </button>
          ))}
        </div>
      )}

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void ask(question); }}>
        <input className="input text-lg" placeholder={t("askTypeHere")} aria-label={t("askTypeHere")} value={question} maxLength={300} onChange={(e) => setQuestion(e.target.value)} />
        <button className="btn-primary" disabled={busy || !question.trim()}>{t("askSend")}</button>
      </form>

      {notice && <p role="alert" className="rounded-2xl bg-rose-soft p-3 text-rose">{notice}</p>}

      {res && (
        <section className={`card space-y-4 border-2 ${res.safety ? "border-rose" : res.found ? "border-honey-400/60" : "border-line"}`} aria-live="polite">
          <p className="text-2xl font-semibold leading-relaxed">{res.answer}</p>
          {res.sources.length > 0 && (
            <div className="space-y-1 text-muted">
              <p className="text-sm font-semibold">🐝 {t("askHeard")}:</p>
              {res.sources.map((s) => (
                <p key={s.id} className="text-sm">{when(s.happened_at)} — {s.text}</p>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={() => void speak(res.answer)}>🔊 {t("askSay")}</button>
            {res.safety === "emergency" ? (
              <a href="tel:112" className="btn-primary bg-rose text-on-honey">112</a>
            ) : res.familyPhone ? (
              <a href={`tel:${res.familyPhone.replace(/\s/g, "")}`} className="btn-primary">📞 {t("askCall")}</a>
            ) : (
              <button className="btn-ghost" onClick={() => { setRes(null); setQuestion(""); }}>{t("tryAgain")}</button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
