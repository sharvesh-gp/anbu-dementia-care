import type { Code, HarmfulCode } from "@/content/rubric";
import type { Scenario } from "@/content/scenarios";
import { ruleCodes, sanitizeReply } from "./rules";
import { CONFIDENCE_THRESHOLD, verdictFromCodes, type GradeResult } from "./verdict";

export type Classifier = (
  scenario: Scenario,
  reply: string,
) => Promise<{ codes: Code[]; understood: boolean; confidence: number; modelId: string }>;

// Grade one free-form reply. Order: sanitise → rules (decisive if harmful) → Nova → abstain
// when Nova is unsure, fails, or did not understand.
export async function gradeReply(scenario: Scenario, rawReply: string, classify: Classifier): Promise<GradeResult> {
  const reply = sanitizeReply(rawReply);
  if (reply.replace(/[\p{P}\s]/gu, "").length < 3) {
    return { verdict: "unsure", codes: [], confidence: null, abstained: true, grader: "rules", modelId: null };
  }

  const harmful: HarmfulCode[] = ruleCodes(reply);
  if (harmful.length > 0) {
    return { verdict: "try_again", codes: harmful, confidence: 1, abstained: false, grader: "rules", modelId: null };
  }

  try {
    const out = await classify(scenario, reply);
    if (!out.understood || out.confidence < CONFIDENCE_THRESHOLD || out.codes.length === 0) {
      return { verdict: "unsure", codes: out.codes, confidence: out.confidence, abstained: true, grader: "nova", modelId: out.modelId };
    }
    return {
      verdict: verdictFromCodes(out.codes, scenario),
      codes: out.codes,
      confidence: out.confidence,
      abstained: false,
      grader: "nova",
      modelId: out.modelId,
    };
  } catch {
    return { verdict: "unsure", codes: [], confidence: null, abstained: true, grader: "nova", modelId: null };
  }
}

export function gradeTap(scenario: Scenario, optionId: string): GradeResult | null {
  const opt = scenario.taps.find((t) => t.id === optionId);
  if (!opt) return null;
  return { verdict: opt.verdict, codes: opt.codes, confidence: 1, abstained: false, grader: "tap", modelId: null };
}
