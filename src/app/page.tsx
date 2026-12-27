"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApp } from "./providers";
import { backend } from "@/lib/client/backend";
import { BeeMark } from "@/components/BeeMark";

const DEMO_EMAIL = process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "";
const DEMO_PASSWORD = process.env.NEXT_PUBLIC_DEMO_PASSWORD ?? "";

const MOMENT = {
  amma: { ta: "நீதான் என் பணத்தை எடுத்த!", en: "You took my money!" },
  you: { ta: "நான் ஏன் திருடப் போறேன்?", en: "Why would I steal from you?" },
  better: { ta: "பணம் காணோமா பாட்டி? வாங்க, சேர்ந்து தேடலாம்.", en: "Your money is missing, Grandma? Let's look together." },
  saidLabel: { ta: "பாட்டி", en: "Grandma" },
  youLabel: { ta: "நீங்கள்", en: "You" },
  betterLabel: { ta: "அடுத்த முறை", en: "Next time" },
  badge: { ta: "Bee கேட்டது · மாலை 6:12", en: "Heard by Bee · 6:12 pm" },
};

export default function Landing() {
  const { t, pick, user, loading, refresh, lang, langChosen, setLang } = useApp();
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) location.replace("/today");
  }, [loading, user]);

  async function submit(e?: React.FormEvent, demo = false) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    const creds = demo ? { email: DEMO_EMAIL, password: DEMO_PASSWORD } : { email: email.trim(), password };
    const res =
      mode === "signup" && !demo
        ? await backend().auth.signUp.email({ ...creds, name: name.trim() || creds.email.split("@")[0] })
        : await backend().auth.signIn.email(creds);
    setBusy(false);
    if (res.error) {
      const code = String(res.error.code ?? "");
      setError(code.includes("INVALID_EMAIL_OR_PASSWORD") ? t("errorCredentials") : code.includes("EXIST") ? t("errorExists") : t("errorGeneric"));
      return;
    }
    await refresh();
    location.replace("/today");
  }

  return (
    <div className="space-y-8 py-4">
      {!langChosen && (
        <section className="card border-honey-400/50" aria-label="Language / மொழி">
          <p className="mb-3 text-lg font-semibold">Choose your language · உங்கள் மொழியைத் தேர்ந்தெடுங்கள்</p>
          <div className="grid grid-cols-2 gap-3">
            <button className={lang === "ta" ? "btn-primary" : "btn-ghost"} onClick={() => setLang("ta")} lang="ta">தமிழ்</button>
            <button className={lang === "en" ? "btn-primary" : "btn-ghost"} onClick={() => setLang("en")} lang="en">English</button>
          </div>
        </section>
      )}

      <section className="honeycomb relative overflow-hidden rounded-3xl px-1 pb-2 pt-6">
        <BeeMark className="absolute right-2 top-0 size-14" float />
        <p className="kicker pr-16">{t("kicker")}</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight">
          <span className="text-glow text-honey-400">{t("tagline").split(". ")[0]}.</span>{" "}
          <span>{t("tagline").split(". ").slice(1).join(". ")}</span>
        </h1>
        <p className="mt-4 text-lg text-muted">{t("heroBody")}</p>

        <div className="card mt-6 space-y-3" aria-label="Example">
          <p className="chip bg-sun-soft text-honey-300">🐝 {pick(MOMENT.badge)}</p>
          <p><span className="text-muted">{pick(MOMENT.saidLabel)}:</span> “{pick(MOMENT.amma)}”</p>
          <p><span className="text-muted">{pick(MOMENT.youLabel)}:</span> <span className="text-rose">“{pick(MOMENT.you)}”</span></p>
          <p className="rounded-2xl border border-honey-400/40 bg-sun-soft p-3">
            <span className="text-honey-300">{pick(MOMENT.betterLabel)}:</span> “{pick(MOMENT.better)}”
          </p>
        </div>

        <p className="mt-4 chip bg-sun-soft text-honey-300">{t("stat")}</p>
        <Link href="/how-it-works" className="btn-ghost mt-4 w-full">{t("howItWorks")} →</Link>
      </section>

      <section className="card" aria-labelledby="auth-title">
        <div className="mb-4 grid grid-cols-2 gap-2" role="tablist">
          {(["signup", "signin"] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? "btn-primary" : "btn-ghost"} onClick={() => setMode(m)}>
              {t(m === "signup" ? "signUp" : "signIn")}
            </button>
          ))}
        </div>
        <h2 id="auth-title" className="sr-only">{t(mode === "signup" ? "signUp" : "signIn")}</h2>
        <form className="space-y-3" onSubmit={(e) => void submit(e)}>
          {mode === "signup" && (
            <div>
              <label className="label" htmlFor="name">{t("yourName")}</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">{t("email")}</label>
            <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">{t("password")}</label>
            <input id="password" type="password" required minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
          </div>
          {error && <p role="alert" className="rounded-2xl bg-rose-soft p-3 text-rose">{error}</p>}
          <button className="btn-primary w-full" disabled={busy}>{t(mode === "signup" ? "signUp" : "signIn")}</button>
        </form>
        {DEMO_EMAIL && (
          <button className="btn-ghost mt-3 w-full" disabled={busy} onClick={() => void submit(undefined, true)}>{t("tryDemo")}</button>
        )}
      </section>

      <section className="card text-sm text-muted">
        <h2 className="mb-1 text-base font-semibold text-ink">{t("privacyTitle")}</h2>
        <p>{t("privacyBody")}</p>
      </section>
    </div>
  );
}
