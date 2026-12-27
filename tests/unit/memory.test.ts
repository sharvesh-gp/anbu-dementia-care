import { describe, expect, it } from "vitest";
import { answerQuestion, datesConsistent, type Answerer, type MemoryNote } from "@/lib/memory/ask";
import { safetyTopic } from "@/lib/memory/safety";
import { dayUpdate, englishFactsOk, verifyNote } from "@/lib/memory/extract";

const NOW = new Date("2026-12-07T12:00:00+05:30"); // Monday
const notes: MemoryNote[] = [
  { id: 1, happened_at: "2026-12-07T07:51:00+05:30", kind: "plan", text_en: "Ravi will visit Amma on Sunday morning.", text_ta: "ரவி ஞாயிற்றுக்கிழமை காலையில அம்மாவை பார்க்க வருவார்." },
  { id: 2, happened_at: "2026-12-07T07:52:00+05:30", kind: "plan", text_en: "Doctor appointment on Thursday at 10 AM.", text_ta: "வியாழக்கிழமை காலை 10 மணிக்கு டாக்டர் அப்பாயின்ட்மென்ட்." },
];
const opts = { lang: "en" as const, family: "Meena", recipient: "Amma", now: NOW };
const fake = (found: boolean, answer: string, note_ids: number[]): Answerer => async () => ({ found, answer, note_ids, modelId: "m" });

describe("safety topics never reach the model", () => {
  it.each([
    ["நான் மாத்திரை சாப்பிட்டேனா?", "medicine"],
    ["Did I take my tablets?", "medicine"],
    ["The bank wants my OTP", "money"],
    ["எனக்கு நெஞ்சு வலிக்குது", "emergency"],
    ["I fell in the bathroom", "emergency"],
    ["Who is coming on Sunday?", null],
  ])("%s → %s", (q, topic) => expect(safetyTopic(q)).toBe(topic));

  it("returns the fixed reply without calling the model", async () => {
    let called = false;
    const r = await answerQuestion("Did I take my pills?", notes, opts, async () => { called = true; return { found: true, answer: "Yes", note_ids: [1], modelId: "m" }; });
    expect(called).toBe(false);
    expect(r.safety).toBe("medicine");
    expect(r.answer).toContain("pill box");
  });
});

describe("grounded answers", () => {
  it("accepts an answer that cites a real note and keeps its day", async () => {
    const r = await answerQuestion("Who is visiting?", notes, opts, fake(true, "Ravi will visit you on Sunday morning.", [1]));
    expect(r).toMatchObject({ found: true, answer: "Ravi will visit you on Sunday morning." });
    expect(r.sources).toHaveLength(1);
  });
  it("treats an answer citing no real note as not found", async () => {
    const r = await answerQuestion("Did Priya call?", notes, opts, fake(true, "Yes, Priya called.", [99]));
    expect(r.found).toBe(false);
    expect(r.answer).toContain("don't remember");
  });
  it("falls back to the note's own words when the model changes a day or time", async () => {
    const r1 = await answerQuestion("When is the doctor?", notes, opts, fake(true, "The doctor is tomorrow at 10.", [2]));
    expect(r1.answer).toContain("Thursday at 10 AM");
    const r2 = await answerQuestion("When is the doctor?", notes, opts, fake(true, "The doctor is on Thursday at 11.", [2]));
    expect(r2.answer).toContain("Here is what I heard");
  });
  it("model errors and empty memory are 'not found', never a guess", async () => {
    const boom: Answerer = async () => { throw new Error("throttled"); };
    expect((await answerQuestion("Who came?", notes, opts, boom)).found).toBe(false);
    expect((await answerQuestion("Who came?", [], opts, fake(true, "Ravi", [1]))).found).toBe(false);
  });
  it("datesConsistent rejects invented weekdays and numbers", () => {
    expect(datesConsistent("Ravi comes on Sunday morning.", [notes[0]], NOW)).toBe(true);
    expect(datesConsistent("Ravi comes on Saturday.", [notes[0]], NOW)).toBe(false);
    expect(datesConsistent("Doctor on Thursday at 9.", [notes[1]], NOW)).toBe(false);
  });
});

describe("memory notes from Bee", () => {
  it("drops notes whose day, time or food disagrees with what was said", () => {
    const src = "வியாழக்கிழமை காலை 10 மணிக்கு டாக்டர் அப்பாயின்ட்மென்ட் இருக்கு";
    expect(verifyNote({ text_en: "Doctor on Thursday at 10 AM.", text_ta: "வியாழக்கிழமை 10 மணிக்கு டாக்டர்." }, src)).toBe(true);
    expect(verifyNote({ text_en: "Doctor on Monday at 10 AM.", text_ta: "திங்கட்கிழமை 10 மணிக்கு டாக்டர்." }, src)).toBe(false);
    expect(verifyNote({ text_en: "Doctor on Thursday at 11 AM.", text_ta: "வியாழக்கிழமை 11 மணிக்கு." }, src)).toBe(false);
    expect(verifyNote({ text_en: "Amma ate idli and sambar.", text_ta: "அம்மா இட்லி சாம்பார் சாப்பிட்டார்." }, "இட்லியும் சட்னியும் ரெடி")).toBe(false);
    // family words: Grandma must be பாட்டி (never அன்னை), and the Tamil may not name a person the English doesn't
    expect(verifyNote({ text_en: "Grandma had tea by Grandpa's photo.", text_ta: "பாட்டி தாத்தாவின் புகைப்படம் அருகில் தேநீர் குடித்தார்." }, "tea by his photo")).toBe(true);
    expect(verifyNote({ text_en: "Grandma had tea by Grandpa's photo.", text_ta: "அன்னை தாத்தாவின் புகைப்படம் அருகில் தேநீர் குடித்தார்." }, "tea by his photo")).toBe(false);
    expect(verifyNote({ text_en: "Grandma had tea.", text_ta: "பாட்டி தாத்தாவுடன் தேநீர் குடித்தார்." }, "tea")).toBe(false);
    expect(verifyNote({ text_en: "Temple visit at 6 PM.", text_ta: "6 மணிக்கு கோயில்." }, "ஆறு மணிக்குப் போலாம்")).toBe(true);
  });
  it("the family update is the verified notes in time order, not rewritten", () => {
    const u = dayUpdate([{ ...notes[1] }, { ...notes[0] }])!;
    expect(u.summary_en.indexOf("Ravi")).toBeLessThan(u.summary_en.indexOf("Doctor"));
    expect(u.summary_en).toContain("Thursday at 10 AM");
    expect(u.summary_ta).toContain("வியாழக்கிழமை");
    expect(dayUpdate([])).toBeNull();
  });

  it("keeps the English wording when only the Tamil can't be verified", () => {
    expect(englishFactsOk("Doctor on Thursday at 10 AM.", "doctor Thursday at ten")).toBe(true);
    expect(englishFactsOk("Doctor on Monday at 10 AM.", "doctor Thursday at ten")).toBe(false);
    expect(englishFactsOk("Meera will bring biryani.", "meera is coming")).toBe(false);
  });
});
