import { CODE_LABEL, isGood, isHarmful, type Code, type Lang } from "@/content/rubric";
import type { Scenario } from "@/content/scenarios";

export type GradeVerdict = "good" | "nearly" | "try_again" | "unsure";

export interface GradeResult {
  verdict: GradeVerdict;
  codes: Code[];
  confidence: number | null;
  abstained: boolean;
  grader: "rules" | "nova" | "tap" | "rules+nova";
  modelId: string | null;
}

export const CONFIDENCE_THRESHOLD = 0.6;

// Codes → verdict. Harmful always wins; otherwise count how many of the scenario's target
// techniques were shown.
// A reply with no arguing-type code has, by definition, not argued.
const ARGUING: Code[] = ["ARGUE", "HARSH_TRUTH", "QUIZ_MEMORY", "BLAME", "SCOLD"];
// Supporting techniques: necessary but not enough on their own for "good".
const SUPPORTING: Code[] = ["NO_ARGUE", "SIMPLE"];

export function withImplied(codes: Code[]): Code[] {
  return codes.some((c) => ARGUING.includes(c)) || codes.includes("NO_ARGUE") ? codes : [...codes, "NO_ARGUE"];
}

export function verdictFromCodes(rawCodes: Code[], scenario: Scenario): Exclude<GradeVerdict, "unsure"> {
  if (rawCodes.some(isHarmful)) return "try_again";
  const codes = withImplied(rawCodes);
  const hits = scenario.targets.filter((t) => codes.includes(t));
  const coreHit = hits.some((t) => !SUPPORTING.includes(t));
  if (hits.length >= 2 && coreHit) return "good";
  if (hits.length >= 1 || codes.some(isGood)) return "nearly";
  return "try_again";
}

export interface Feedback {
  headline: string;
  used: string[]; // techniques the caregiver showed
  missing: string[]; // target techniques not shown
  harmful: string[]; // harmful patterns found
  tip: string; // reviewed, scenario-specific coaching line
  modelReply: string;
}

const HEADLINES: Record<GradeVerdict, Record<Lang, string>> = {
  good: { ta: "அருமை! இதுதான் சரியான வழி.", en: "Well done. That is the way." },
  nearly: { ta: "நல்ல தொடக்கம். இன்னும் கொஞ்சம்.", en: "A good start. Nearly there." },
  try_again: { ta: "பரவாயில்லை, மீண்டும் முயலுங்கள்.", en: "That's okay — let's try once more." },
  unsure: {
    ta: "சரியாகக் கேட்கவில்லை. மீண்டும் சொல்லுங்கள், அல்லது ஒரு பதிலைத் தொடுங்கள்.",
    en: "I'm not sure I understood. Please say it again, or tap an answer.",
  },
};

export function buildFeedback(result: GradeResult, scenario: Scenario, lang: Lang): Feedback {
  const label = (c: Code) => CODE_LABEL[c][lang];
  return {
    headline: HEADLINES[result.verdict][lang],
    used: result.codes.filter(isGood).map(label),
    missing:
      result.verdict === "unsure"
        ? []
        : scenario.targets.filter((t) => !(result.verdict === "try_again" ? result.codes : withImplied(result.codes)).includes(t)).map(label),
    harmful: result.codes.filter(isHarmful).map(label),
    tip: scenario.tip[lang],
    modelReply: scenario.modelReply[lang],
  };
}
