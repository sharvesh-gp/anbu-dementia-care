"use client";
import { useState } from "react";
import { useApp } from "../providers";
import { SCENARIOS } from "@/content/scenarios";

// Static, reviewed content only. No AI, no network, no sign-in required.
export default function HelpNow() {
  const { t, pick } = useApp();
  const [slug, setSlug] = useState<string | null>(null);
  const s = SCENARIOS.find((x) => x.slug === slug);

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold text-leaf">{t("helpNow")}</h1>
      {!s ? (
        <>
          <p className="text-lg">{t("helpNowIntro")}</p>
          <ul className="space-y-2">
            {SCENARIOS.map((x) => (
              <li key={x.slug}>
                <button className="card w-full text-left text-lg font-semibold hover:bg-leaf-soft" onClick={() => setSlug(x.slug)}>
                  {pick(x.title)}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h2 className="text-2xl font-bold">{pick(s.title)}</h2>
          <ol className="space-y-3">
            {s.helpNow.map((step, i) => (
              <li key={i} className="card flex gap-4 border-2 border-leaf bg-leaf-soft text-xl font-semibold leading-relaxed">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-leaf text-on-honey">{i + 1}</span>
                <span>{pick(step)}</span>
              </li>
            ))}
          </ol>
          <button className="btn-ghost w-full" onClick={() => setSlug(null)}>←</button>
        </>
      )}
      <div className="card bg-rose-soft">
        <p className="text-lg font-semibold">{t("helplineNote")}</p>
        <a href="tel:112" className="btn-primary mt-3 w-full text-xl">112</a>
      </div>
    </div>
  );
}
