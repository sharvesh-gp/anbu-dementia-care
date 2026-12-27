import type { GradeVerdict } from "./grading/verdict";

// Spaced review: a pass doubles the interval along 1 → 3 → 7 → 14 → 30 days;
// "nearly" keeps it; "try_again" resets to 1 day; "unsure" changes nothing.
const LADDER = [1, 3, 7, 14, 30];

export function nextInterval(current: number, verdict: GradeVerdict): number {
  if (verdict === "unsure") return current;
  if (verdict === "try_again") return 1;
  if (verdict === "nearly") return Math.max(1, current);
  const idx = LADDER.findIndex((d) => d > current);
  return idx === -1 ? LADDER[LADDER.length - 1] : LADDER[idx];
}

export function dueAt(from: Date, intervalDays: number): Date {
  return new Date(from.getTime() + intervalDays * 24 * 60 * 60 * 1000);
}
