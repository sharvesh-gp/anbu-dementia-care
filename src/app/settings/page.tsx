"use client";
import { useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { api, backend } from "@/lib/client/backend";

export default function SettingsPage() {
  return (
    <RequireAuth>
      <SettingsInner />
    </RequireAuth>
  );
}

function SettingsInner() {
  const { t, lang, setLang, profile, user, refresh } = useApp();
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function update(patch: Record<string, unknown>) {
    const r = await backend().from("profiles").update(patch).eq("id", user!.id);
    if (r.error) setError(t("errorGeneric"));
    await refresh();
  }

  async function deleteAccount() {
    const r = await api("/api/account/delete", { method: "POST", body: JSON.stringify({ confirm }) });
    if (!r.ok) return setError(t("errorGeneric"));
    await backend().auth.signOut().catch(() => undefined);
    location.replace("/");
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">{t("settingsTitle")}</h1>
      {error && <p role="alert" className="text-clay-dark">{error}</p>}
      <div className="card space-y-3">
        <p className="label">{t("language")}</p>
        <div className="grid grid-cols-2 gap-2">
          {(["ta", "en"] as const).map((l) => (
            <button key={l} aria-pressed={lang === l} className={lang === l ? "btn-primary" : "btn-ghost"} onClick={() => setLang(l)}>
              {l === "ta" ? "தமிழ்" : "English"}
            </button>
          ))}
        </div>
      </div>
      <label className="card flex items-start gap-3">
        <input type="checkbox" className="mt-1 size-5" checked={profile?.save_transcripts ?? true} onChange={(e) => void update({ save_transcripts: e.target.checked })} />
        <span>{t("saveTranscripts")}</span>
      </label>
      <div className="card space-y-3 border-2 border-clay">
        <p className="font-semibold">{t("deleteAccount")}</p>
        <input className="input" placeholder={t("deleteConfirm")} aria-label={t("deleteConfirm")} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <button className="btn-primary w-full" disabled={confirm !== "DELETE"} onClick={() => void deleteAccount()}>{t("deleteAccount")}</button>
      </div>
    </div>
  );
}
