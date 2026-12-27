import { describe, expect, it, vi } from "vitest";
import { ruleCodes, sanitizeReply } from "@/lib/grading/rules";
import { gradeReply, gradeTap, type Classifier } from "@/lib/grading/grade";
import { verdictFromCodes, buildFeedback } from "@/lib/grading/verdict";
import { nextInterval } from "@/lib/schedule";
import { SCENARIOS, getScenario } from "@/content/scenarios";
import { ALL_CODES, CODE_LABEL } from "@/content/rubric";

const spouse = getScenario("asks-for-appa")!;

describe("rule layer", () => {
  it.each([
    ["அம்மா, உங்களுக்கு ஞாபகம் இல்லையா?", ["QUIZ_MEMORY"]],
    ["Amma, don't you remember? I told you.", ["QUIZ_MEMORY", "SCOLD"]],
    ["இப்பதானே சொன்னேன்! எத்தனை தடவை கேட்பீங்க?", ["SCOLD"]],
    ["If you don't take it, I'll put you in hospital", ["THREAT"]],
    ["என்னையே தெரியலையா?", ["QUIZ_MEMORY"]],
  ])("flags harmful reply %s", (reply, expected) => {
    expect(ruleCodes(reply).sort()).toEqual([...expected].sort());
  });

  it.each([
    "அப்பாவை நினைச்சு கவலையா இருக்கீங்களா அம்மா? வாங்க, டீ குடிக்கலாம்.",
    "You're worried about Appa, aren't you? Come, let's have tea.",
    "I'm right here with you.",
  ])("does not flag a kind reply: %s", (reply) => {
    expect(ruleCodes(reply)).toEqual([]);
  });

  it("masks long numbers and caps length", () => {
    expect(sanitizeReply("my otp is 123 456 and card 4111-1111-1111-1111")).toBe("my otp is [number] and card [number]");
    expect(sanitizeReply("a".repeat(2000))).toHaveLength(1000);
  });
});

describe("verdicts", () => {
  it("harmful beats good", () => {
    expect(verdictFromCodes(["VALIDATE", "REDIRECT", "ARGUE"], spouse)).toBe("try_again");
  });
  it("a core technique plus not arguing is good; support-only is nearly", () => {
    expect(verdictFromCodes(["VALIDATE", "REDIRECT"], spouse)).toBe("good");
    expect(verdictFromCodes(["VALIDATE"], spouse)).toBe("good"); // NO_ARGUE implied: no arguing code
    expect(verdictFromCodes(["NO_ARGUE"], spouse)).toBe("nearly");
    expect(verdictFromCodes(["SIMPLE"], getScenario("refuses-bath")!)).toBe("nearly");
    expect(verdictFromCodes([], spouse)).toBe("nearly"); // only the implied NO_ARGUE
    expect(verdictFromCodes(["VALIDATE", "HARSH_TRUTH"], spouse)).toBe("try_again");
  });
});

describe("gradeReply", () => {
  const ok: Classifier = async () => ({ codes: ["VALIDATE", "NO_ARGUE", "REDIRECT"], understood: true, confidence: 0.9, modelId: "m" });

  it("never calls the model when rules find harm", async () => {
    const spy = vi.fn(ok);
    const r = await gradeReply(spouse, "I told you already, don't you remember?", spy);
    expect(r.verdict).toBe("try_again");
    expect(r.grader).toBe("rules");
    expect(spy).not.toHaveBeenCalled();
  });

  it("uses Nova codes for a kind reply", async () => {
    const r = await gradeReply(spouse, "You miss Appa, don't you? Let's listen to his song.", ok);
    expect(r).toMatchObject({ verdict: "good", grader: "nova", abstained: false });
  });

  it("abstains on low confidence, not understood, model error, or empty input", async () => {
    const low: Classifier = async () => ({ codes: ["VALIDATE"], understood: true, confidence: 0.3, modelId: "m" });
    const lost: Classifier = async () => ({ codes: [], understood: false, confidence: 0.9, modelId: "m" });
    const boom: Classifier = async () => { throw new Error("throttled"); };
    for (const c of [low, lost, boom]) {
      expect((await gradeReply(spouse, "something the caregiver said", c)).verdict).toBe("unsure");
    }
    expect((await gradeReply(spouse, " .. ", ok)).abstained).toBe(true);
  });
});

describe("tap answers and feedback", () => {
  it("every scenario has exactly one good tap and valid codes", () => {
    for (const s of SCENARIOS) {
      expect(s.taps.filter((t) => t.verdict === "good")).toHaveLength(1);
      for (const t of s.taps) for (const c of t.codes) expect(ALL_CODES).toContain(c);
      for (const t of s.targets) expect(ALL_CODES).toContain(t);
      expect(gradeTap(s, "b")).not.toBeNull();
    }
  });
  it("tap verdicts agree with the code-based verdict", () => {
    for (const s of SCENARIOS) for (const t of s.taps) {
      const v = verdictFromCodes(t.codes, s);
      expect(`${s.slug}/${t.id}:${v}`).toBe(`${s.slug}/${t.id}:${t.verdict}`);
    }
  });
  it("feedback is always reviewed content in the chosen language", () => {
    const fb = buildFeedback({ verdict: "nearly", codes: ["VALIDATE"], confidence: 0.9, abstained: false, grader: "nova", modelId: "m" }, spouse, "ta");
    expect(fb.tip).toBe(spouse.tip.ta);
    expect(fb.used).toEqual([CODE_LABEL.VALIDATE.ta]);
    expect(fb.missing).toContain(CODE_LABEL.REDIRECT.ta);
  });
  it("all scenario text exists in Tamil and English", () => {
    for (const s of SCENARIOS) {
      for (const t of [s.title, s.situation, s.personLine, s.modelReply, s.tip, ...s.helpNow, ...s.taps.map((x) => x.text)]) {
        expect(t.ta.length).toBeGreaterThan(0);
        expect(t.en.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("spaced review", () => {
  it("walks the ladder and resets on try again", () => {
    expect(nextInterval(1, "good")).toBe(3);
    expect(nextInterval(3, "good")).toBe(7);
    expect(nextInterval(30, "good")).toBe(30);
    expect(nextInterval(14, "try_again")).toBe(1);
    expect(nextInterval(7, "nearly")).toBe(7);
    expect(nextInterval(7, "unsure")).toBe(7);
  });
});
