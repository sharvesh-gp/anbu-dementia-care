"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { BeeMoments } from "@/components/BeeMoments";
import { BeeSync } from "@/components/BeeSync";
import { BeeSample } from "@/components/BeeSample";
import { BeeMark, Hex } from "@/components/BeeMark";
import { backend } from "@/lib/client/backend";

interface Consent { person_told: boolean; family_agreed: boolean; private_excluded: boolean; understands_data: boolean; responsible_name: string; agreed_at: string; revoked_at: string | null }

const KEYS = ["person_told", "family_agreed", "private_excluded", "understands_data"] as const;
const LABEL = { person_told: "agreePersonTold", family_agreed: "agreeFamily", private_excluded: "agreePrivate", understands_data: "agreeData" } as const;

export default function BeePage() {
  return (
    <RequireAuth>
      <BeeInner />
    </RequireAuth>
  );
}

function BeeInner() {
  const { t, user } = useApp();
  const [consent, setConsent] = useState<Consent | null | undefined>(undefined);
  const [boxes, setBoxes] = useState<Record<(typeof KEYS)[number], boolean>>({ person_told: false, family_agreed: false, private_excluded: false, understands_data: false });
  const [responsible, setResponsible] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await backend().from("bee_consents").select("*").maybeSingle();
    setConsent((r.data as Consent) ?? null);
  }, []);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const active = !!consent && !consent.revoked_at;

  async function save() {
    const row = { ...boxes, responsible_name: responsible.trim().slice(0, 80) };
    const r = consent
      ? await backend().from("bee_consents").update({ ...row, agreed_at: new Date().toISOString(), revoked_at: null }).eq("owner_id", user!.id)
      : await backend().from("bee_consents").insert(row);
    if (r.error) return setError(t("errorGeneric"));
    await load();
  }
  async function revoke() {
    await backend().from("bee_consents").update({ revoked_at: new Date().toISOString() }).eq("owner_id", user!.id);
    await load();
  }

  return (
    <div className="space-y-8">
      <section className="honeycomb relative rounded-3xl pt-4">
        <BeeMark className="absolute right-0 top-0 size-12" float />
        <p className="kicker pr-16">Amazon Bee</p>
        <h1 className="mt-2 pr-14 text-3xl font-extrabold">{t("beeConnect")}</h1>
        <p className="mt-2 text-muted">{t("beeHowBody")}</p>
      </section>

      {consent === undefined ? null : active ? (
        <section className="card flex items-center justify-between gap-3 border-leaf/50">
          <p><span aria-hidden className="text-leaf">✓</span> {t("agreeActive")} · {consent!.responsible_name}</p>
          <button className="btn-ghost min-h-10 px-4 py-1 text-sm" onClick={() => void revoke()}>{t("agreeRevoke")}</button>
        </section>
      ) : (
        <section className="card space-y-4 border-honey-400/50" aria-labelledby="agree-title">
          <h2 id="agree-title" className="text-xl font-bold">{t("beeAgreementTitle")}</h2>
          <p className="text-muted">{t("beeAgreementIntro")}</p>
          {KEYS.map((k) => (
            <label key={k} className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 size-5 accent-honey-400" checked={boxes[k]} onChange={(e) => setBoxes({ ...boxes, [k]: e.target.checked })} />
              <span>{t(LABEL[k])}</span>
            </label>
          ))}
          <div>
            <label className="label" htmlFor="responsible">{t("responsibleName")}</label>
            <input id="responsible" className="input" value={responsible} maxLength={80} onChange={(e) => setResponsible(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-rose">{error}</p>}
          <button className="btn-primary w-full" disabled={!KEYS.every((k) => boxes[k]) || !responsible.trim()} onClick={() => void save()}>
            {t("agreeSave")}
          </button>
        </section>
      )}

      <BeeSync />

      <BeeSample />

      <section className="space-y-3">
        <h2 className="text-xl font-bold">{t("beeStepsTitle")}</h2>
        {(["beeStep1", "beeStep2", "beeStep3"] as const).map((k, i) => (
          <div key={k} className="card flex items-center gap-4">
            <Hex>{i + 1}</Hex>
            <p>{t(k)}</p>
          </div>
        ))}
      </section>

      <BeeMoments limit={20} />
    </div>
  );
}
