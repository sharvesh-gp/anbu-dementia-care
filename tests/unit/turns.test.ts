import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { maskNumbers, pseudonymise, toTurns, isGenericVoice } from "@/lib/bee/turns";
import { utterancesOf, validMoments, voiceHint, type BeeConversation, type Utterance } from "@/lib/bee/moments";
import { processWithConsent, rolesFrom, type ModelDeps } from "../../connector/bee-connector";

const two = JSON.parse(readFileSync("connector/fixtures/two-voices.json", "utf8"));
const conv = two.conversations[0] as BeeConversation;
const WEARER = two.wearer_name as string;
const u = (speaker: string, text: string, at: number): Utterance => ({ speaker, text, spoken_at: at });

describe("pseudonymise: no real name leaves the computer", () => {
  const out = pseudonymise(utterancesOf(conv), WEARER);
  it("turns the wearer's own name into 'wearer' and keeps generic labels", () => {
    expect(new Set(out.map((x) => x.speaker))).toEqual(new Set(["wearer", "unknown"]));
    expect(JSON.stringify(out)).not.toContain(WEARER);
  });
  it("is case-insensitive about the wearer's name", () => {
    expect(pseudonymise([u("PRIYA", "hi", 1)], "priya")[0].speaker).toBe("wearer");
  });
  it("numbers other named voices in order and never keeps their names", () => {
    const r = pseudonymise([u("Meena", "a", 1), u("Dev", "b", 2), u("Meena", "c", 3)], "Priya");
    expect(r.map((x) => x.speaker)).toEqual(["other_1", "other_2", "other_1"]);
  });
  it("without a known wearer name, a named voice is still not exposed", () => {
    expect(pseudonymise([u("Priya", "hi", 1)], undefined)[0].speaker).toBe("other_1");
  });
  it("recognises generic labels", () => {
    for (const l of ["Unknown", "speaker_1", "Speaker 2", ""]) expect(isGenericVoice(l), l).toBe(true);
    expect(isGenericVoice("Priya")).toBe(false);
  });
});

describe("toTurns: Bee splits one reply into several short lines", () => {
  const raw = pseudonymise(utterancesOf(conv), WEARER);
  const turns = toTurns(raw);
  it("joins a reply that Bee split across lines into one turn", () => {
    const purse = turns.find((t) => t.text.startsWith("Your money is missing?"))!;
    expect(purse.speaker).toBe("wearer");
    expect(purse.text).toBe("Your money is missing? That must be so worrying. Let's look in the cupboard together.");
    expect(turns.length).toBeLessThan(raw.length);
  });
  it("keeps the weaker reply whole, including the part after the first sentence", () => {
    expect(turns.some((t) => t.text === "I told you ten times he isn't coming. Don't you remember?")).toBe(true);
  });
  it("starts a new turn when the same voice speaks again after a long pause", () => {
    const later = turns.find((t) => t.text.startsWith("A different, much later remark"))!;
    expect(later.text).toBe("A different, much later remark from the same voice.");
  });
  it("alternates voices after merging", () => {
    for (let i = 1; i < turns.length; i++) expect(turns[i].speaker === turns[i - 1].speaker && Number(turns[i].spoken_at) - Number(turns[i - 1].spoken_at) < 10_000).toBe(false);
  });
  it("does nothing when every line carries the same label (voices not told apart)", () => {
    const all = [u("unknown", "a", 1000), u("unknown", "b", 2000), u("unknown", "c", 3000)];
    expect(toTurns(all)).toEqual(all);
  });
  it("treats missing timestamps as back to back", () => {
    const r = toTurns([u("wearer", "one", 0), { speaker: "wearer", text: "two", spoken_at: null }, u("unknown", "x", 5)]);
    expect(r.map((x) => x.text)).toEqual(["one two", "x"]);
  });
});

describe("maskNumbers: no OTP, PIN, phone or account number in a stored line", () => {
  it("masks the fixture's OTP and phone-like runs", () => {
    expect(maskNumbers("My bank OTP is 482913, shall I tell you?")).toBe("My bank OTP is [number], shall I tell you?");
    expect(maskNumbers("call 98765 43210 now")).toBe("call [number] now");
    expect(maskNumbers("PIN 4821")).toBe("PIN [number]");
  });
  it("masks the Tamil OTP line from the sample day", () => {
    const d = JSON.parse(readFileSync("connector/fixtures/day-with-grandma.json", "utf8"));
    const line = d.conversations.flatMap((c: BeeConversation) => utterancesOf(c)).find((x: Utterance) => /482913/.test(x.text)) as Utterance;
    expect(maskNumbers(line.text)).not.toMatch(/482913/);
  });
  it("keeps the short numbers that make a line make sense", () => {
    expect(maskNumbers("Thursday, Grandma, at 10 in the morning.")).toBe("Thursday, Grandma, at 10 in the morning.");
    expect(maskNumbers("at 6 PM, 2 or 3 of them")).toBe("at 6 PM, 2 or 3 of them");
  });
});

describe("voice checks on model-pointed moments", () => {
  const list = [u("unknown", "Where is Grandpa?", 1), u("wearer", "He is at work.", 2), u("wearer", "Come, tea.", 3), u("unknown", "again", 4)];
  const m = (p: number, r: number) => ({ person_index: p, reply_index: r, scenario: "asks-for-appa", confidence: 0.9 });
  it("rejects a pair spoken by one voice when the voices are known", () => {
    expect(validMoments([m(1, 2)], list)).toHaveLength(0);
    expect(validMoments([m(0, 1)], list)).toHaveLength(1);
  });
  it("does not apply when the voices are not told apart", () => {
    const flat = list.map((x) => ({ ...x, speaker: "unknown" }));
    expect(validMoments([m(0, 1)], flat)).toHaveLength(1);
  });
  it("enforces who wears the Bee, only when that voice is present", () => {
    expect(validMoments([m(0, 1)], list, 0.6, { reply: "wearer" })).toHaveLength(1);
    expect(validMoments([m(1, 3)], list, 0.6, { reply: "wearer" })).toHaveLength(0); // reply by the other voice
    expect(validMoments([m(0, 1)], list, 0.6, { person: "wearer" })).toHaveLength(0); // person line not from the wearer
    const noWearer = list.map((x) => ({ ...x, speaker: x.speaker === "wearer" ? "other_1" : x.speaker }));
    expect(validMoments([m(0, 1)], noWearer, 0.6, { reply: "wearer" })).toHaveLength(1);
  });
  it("tells the model about voices only when there are two", () => {
    expect(voiceHint(list.map((x) => ({ ...x, speaker: "unknown" })))).toBe("");
    expect(voiceHint(list, { reply: "wearer" })).toMatch(/wearer is the caregiver/);
    expect(voiceHint(list, { person: "wearer" })).toMatch(/wearer is the person being cared for/);
  });
  it("defaults to the wearer being the caregiver", () => {
    expect(rolesFrom(undefined)).toEqual({ reply: "wearer" });
    expect(rolesFrom("person")).toEqual({ person: "wearer" });
    expect(rolesFrom("any")).toBeUndefined();
  });
});

describe("connector pipeline with a two-voice conversation", () => {
  const anbu = { from: () => ({ select: () => ({ maybeSingle: async () => ({ data: { revoked_at: null } }) }) }) };
  function deps() {
    const seen: { notes: Utterance[][]; moments: Utterance[][] } = { notes: [], moments: [] };
    const d = {
      extractNotes: vi.fn(async (x: Utterance[]) => (seen.notes.push(x), [])),
      // points at the OTP line and the reply to it
      findMoments: vi.fn(async (x: Utterance[]) => {
        seen.moments.push(x);
        const i = x.findIndex((t) => /OTP/.test(t.text) && t.speaker === "unknown");
        return [{ person_index: i, reply_index: i + 1, scenario: "asks-for-appa", confidence: 0.9 }];
      }),
      gradeReply: vi.fn(async () => ({ verdict: "good", codes: [], confidence: 1 })),
      classify: vi.fn(),
    } as unknown as ModelDeps;
    return { d, seen };
  }
  const read = async () => ({ list: [conv], wearer: WEARER });

  it("sends models neutral voice labels and merged turns, never the wearer's name", async () => {
    const { d, seen } = deps();
    await processWithConsent(anbu, "Grandma", read, d);
    const sent = JSON.stringify([...seen.notes, ...seen.moments]);
    expect(sent).not.toContain(WEARER);
    expect(sent).toContain('"wearer"');
    expect(seen.moments[0].some((t) => t.text.includes("Let's look in the cupboard together") && t.text.includes("Your money is missing?"))).toBe(true);
  });
  it("stores masked lines", async () => {
    const { d } = deps();
    const r = await processWithConsent(anbu, "Grandma", read, d);
    expect(r.found).toHaveLength(1);
    expect(JSON.stringify(r.found)).not.toContain("482913");
    expect(r.found[0].person_line).toContain("[number]");
  });
  it("asks the moment finder for the expected roles", async () => {
    const { d } = deps();
    await processWithConsent(anbu, "Grandma", read, d);
    expect((d.findMoments as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1]).toEqual({ reply: "wearer" });
  });
});
