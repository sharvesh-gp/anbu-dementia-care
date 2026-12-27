// A small glowing bee, drawn in SVG (no external images).
export function BeeMark({ className = "size-10", float = false }: { className?: string; float?: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden
      className={`${className} glow-honey ${float ? "animate-float motion-reduce:animate-none" : ""}`}
    >
      <ellipse cx="22" cy="20" rx="12" ry="8" fill="#ece9ff" opacity="0.55" transform="rotate(-25 22 20)" />
      <ellipse cx="42" cy="20" rx="12" ry="8" fill="#ece9ff" opacity="0.55" transform="rotate(25 42 20)" />
      <ellipse cx="32" cy="38" rx="15" ry="18" fill="#ffc83d" />
      <path d="M18 34h28M17 42h30M20 50h24" stroke="#0b0820" strokeWidth="4" strokeLinecap="round" />
      <circle cx="32" cy="18" r="7" fill="#0b0820" />
      <path d="M28 12 24 5M36 12l4-7" stroke="#0b0820" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Hex({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={`flex size-11 shrink-0 items-center justify-center bg-honey-400 font-display text-lg font-bold text-on-honey ${className}`}
      style={{ clipPath: "polygon(25% 5%, 75% 5%, 100% 50%, 75% 95%, 25% 95%, 0% 50%)" }}
    >
      {children}
    </span>
  );
}
