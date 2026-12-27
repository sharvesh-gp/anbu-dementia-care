import type { Utterance } from "./moments";

// Preparing a Bee transcript before any model sees it:
//  1. the voice labels Bee puts on each line (the wearer's first name) become neutral ones. A name
//     that someone actually says out loud in the conversation is not touched;
//  2. consecutive lines from the same voice become one turn, because Bee splits one reply into
//     several short lines;
//  3. numbers that could be an OTP, phone, card or account number are masked before a line is stored.

const GENERIC = /^(unknown|speaker[ _-]?\d+)?$/i;

export const isGenericVoice = (label: string | null | undefined) => GENERIC.test((label ?? "").trim());

// "wearer" is the person wearing the Bee (their name is known from the Bee profile), "other_1",
// "other_2"... are other named voices in order of appearance, and generic labels are kept as they
// are ("unknown", "speaker_2"), since they carry no name.
export function pseudonymise(utts: Utterance[], wearerName?: string | null): Utterance[] {
  const wearer = (wearerName ?? "").trim().toLowerCase();
  const others = new Map<string, string>();
  return utts.map((u) => {
    const label = (u.speaker ?? "").trim();
    if (isGenericVoice(label)) return { ...u, speaker: label ? label.toLowerCase().replace(/[ -]/g, "_") : "unknown" };
    if (wearer && label.toLowerCase() === wearer) return { ...u, speaker: "wearer" };
    if (!others.has(label.toLowerCase())) others.set(label.toLowerCase(), `other_${others.size + 1}`);
    return { ...u, speaker: others.get(label.toLowerCase())! };
  });
}

// Joins consecutive lines from the same voice, when they are close together in time, into one
// turn. Only done when the conversation has at least two distinct voices: if every line carries
// the same label (Bee couldn't tell the voices apart), merging would turn the whole conversation
// into a single turn.
export function toTurns(utts: Utterance[], maxGapMs = 10_000): Utterance[] {
  if (new Set(utts.map((u) => u.speaker)).size < 2) return utts;
  const turns: Utterance[] = [];
  let prevAt = NaN; // when the previous line was spoken
  for (const u of utts) {
    const at = u.spoken_at == null ? NaN : Number(u.spoken_at);
    const last = turns[turns.length - 1];
    const gap = at - prevAt;
    // Unknown timing (NaN) counts as "close": same voice, back to back.
    if (last && last.speaker === u.speaker && (Number.isNaN(gap) || gap <= maxGapMs)) {
      last.text = `${last.text.trim()} ${u.text.trim()}`;
    } else {
      turns.push({ speaker: u.speaker, text: u.text, spoken_at: u.spoken_at });
    }
    prevAt = at;
  }
  return turns;
}

// Stricter than the grader's sanitiser: any run of four or more digits (an OTP, a PIN, a phone or
// account number, a year) is masked in the lines Anbu stores. Short numbers such as "10 in the
// morning" or "Thursday at 10" are kept, because they are what makes a line make sense.
export function maskNumbers(text: string): string {
  return text.replace(/\d[\d\s-]{2,}\d/g, (m) => (m.replace(/\D/g, "").length >= 4 ? "[number]" : m)).replace(/\d{4,}/g, "[number]");
}
