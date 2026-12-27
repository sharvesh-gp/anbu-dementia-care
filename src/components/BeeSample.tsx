"use client";
import { useState } from "react";
import { useApp } from "@/app/providers";
import { accessToken } from "@/lib/client/backend";

// "Try a sample day": for anyone without a Bee (judges, reviewers, a family curious before buying one).
// It calls the server route that runs a made-up day through the real pipeline, behind the same agreement.
type State = { kind: "idle" } | { kind: "working" } | { kind: "done"; m: number; n: number } | { kind: "error"; msg: "beeSampleNoAgreement" | "beeSampleLimit" | "beeSampleError" };

export function BeeSample({ onDone }: { onDone?: () => void }) {
  const { t } = useApp();
  const [state, setState] = useState<State>({ kind: "idle" });

  async function run() {
    setState({ kind: "working" });
    try {
      const token = await accessToken();
      const r = await fetch("/api/bee/sample", { method: "POST", headers: { authorization: `Bearer ${token}` } });
      const body = await r.json().catch(() => ({}));
      if (r.ok && body.ok) {
        setState({ kind: "done", m: body.moments ?? 0, n: body.notes ?? 0 });
        window.dispatchEvent(new Event("anbu:bee-refresh"));
        onDone?.();
      } else if (body.error === "agreement_required") setState({ kind: "error", msg: "beeSampleNoAgreement" });
      else if (body.error === "daily_limit") setState({ kind: "error", msg: "beeSampleLimit" });
      else setState({ kind: "error", msg: "beeSampleError" });
    } catch {
      setState({ kind: "error", msg: "beeSampleError" });
    }
  }

  return (
    <section className="card space-y-3" aria-labelledby="sample-title">
      <h2 id="sample-title" className="text-xl font-bold">{t("beeSampleTitle")}</h2>
      <p className="text-muted">{t("beeSampleHint")}</p>
      <button className="btn-ghost w-full" disabled={state.kind === "working"} onClick={() => void run()}>
        {state.kind === "working" ? t("beeSampleWorking") : t("beeSampleBtn")}
      </button>
      <div aria-live="polite">
        {state.kind === "done" && <p className="text-leaf">✓ {t("beeSampleDone", { m: state.m, n: state.n })}</p>}
        {state.kind === "error" && <p role="alert" className="text-rose">{t(state.msg)}</p>}
      </div>
    </section>
  );
}
