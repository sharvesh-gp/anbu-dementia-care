"use client";
import Link from "next/link";
import { useApp } from "../providers";
import { RequireAuth } from "@/components/Shell";
import { SCENARIOS } from "@/content/scenarios";

export default function PracticeList() {
  const { t, pick } = useApp();
  return (
    <RequireAuth>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{t("allScenarios")}</h1>
        <ul className="space-y-3">
          {SCENARIOS.map((s) => (
            <li key={s.slug}>
              <Link href={`/practice/${s.slug}`} className="card block hover:bg-sun-soft">
                <span className="block text-lg font-semibold">{pick(s.title)}</span>
                <span className="mt-1 block text-muted">{pick(s.personLine)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </RequireAuth>
  );
}
