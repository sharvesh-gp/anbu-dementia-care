"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useApp } from "@/app/providers";
import { BeeMark } from "./BeeMark";

const NAV = [
  { href: "/today", key: "navHome", icon: "☀" },
  { href: "/ask", key: "navAsk", icon: "🐝" },
  { href: "/practice", key: "navPractice", icon: "🎙" },
  { href: "/circle", key: "navCircle", icon: "♥" },
  { href: "/progress", key: "navProgress", icon: "↗" },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const { t, lang, setLang, user, signOut } = useApp();
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-night-900/80 px-4 py-3 backdrop-blur">
        <Link href={user ? "/today" : "/"} className="flex items-center gap-2 font-display text-2xl font-extrabold text-ink">
          <BeeMark className="size-8 shrink-0" /> <span className="text-glow text-honey-400">{t("appName")}</span>
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          <button
            className="btn-ghost min-h-10 shrink-0 px-3 py-1 text-sm"
            onClick={() => setLang(lang === "ta" ? "en" : "ta")}
            aria-label={t("language")}
          >
            {lang === "ta" ? "English" : "தமிழ்"}
          </button>
          <Link href="/help" className="btn-help min-h-10 max-w-[7.5rem] px-3 py-1 text-center text-xs leading-tight">
            {t("helpNow")}
          </Link>
        </div>
      </header>

      <main className="flex-1 px-4 pb-28 pt-2">{children}</main>

      <footer className="px-4 pb-28 text-center text-sm text-muted">
        <p>{t("notMedical")}</p>
        <p className="mt-1">
          <Link href="/how-it-works" className="underline">{t("howItWorks")}</Link>
          {user && (
            <>
              {" · "}
              <Link href="/bee" className="underline">{t("beeConnect")}</Link>
              {" · "}
              <Link href="/group" className="underline">{t("navGroup")}</Link>
            </>
          )}
          {" · "}
          <Link href="/about" className="underline">{t("privacyTitle")}</Link>
          {user && (
            <>
              {" · "}
              <Link href="/settings" className="underline">{t("navSettings")}</Link>
              {" · "}
              <button className="underline" onClick={() => void signOut().then(() => router.replace("/"))}>
                {t("signOut")}
              </button>
            </>
          )}
        </p>
      </footer>

      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-night-950/90 backdrop-blur" aria-label="Main">
          <ul className="mx-auto grid max-w-3xl grid-cols-5">
            {NAV.map((n) => {
              const active = path?.startsWith(n.href);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-16 flex-col items-center justify-center gap-0.5 px-0.5 text-center text-[11px] font-semibold leading-tight ${active ? "text-honey-400" : "text-muted"}`}
                  >
                    <span aria-hidden className="text-xl leading-none">{n.icon}</span>
                    <span className="max-w-full break-words">{t(n.key)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, profile, loading, t } = useApp();
  const path = usePathname();
  if (loading) return <p className="py-10 text-center text-muted">{t("checking")}</p>;
  if (!user) {
    if (typeof window !== "undefined") location.replace("/");
    return null;
  }
  if ((!profile || !profile.onboarded) && path !== "/onboarding" && typeof window !== "undefined") {
    location.replace("/onboarding");
    return null;
  }
  return <>{children}</>;
}
