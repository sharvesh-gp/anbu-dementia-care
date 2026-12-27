import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { clip, langOf, utterancesOf, validMoments, type BeeConversation } from "@/lib/bee/moments";

const fixture = JSON.parse(readFileSync("connector/fixtures/day-with-grandma.json", "utf8"));
const conv = fixture.conversations[0] as BeeConversation;

describe("Bee conversation parsing", () => {
  it("prefers the final (non-realtime) transcription and skips empty utterances", () => {
    const c: BeeConversation = {
      id: 1, start_time: 0,
      transcriptions: [
        { realtime: true, utterances: [{ speaker: "a", text: "live", spoken_at: 1 }] },
        { realtime: false, utterances: [{ speaker: "a", text: "final", spoken_at: 1 }, { speaker: "b", text: "  ", spoken_at: 2 }] },
      ],
    };
    expect(utterancesOf(c).map((u) => u.text)).toEqual(["final"]);
    expect(utterancesOf(conv)).toHaveLength(10);
  });
  it("detects Tamil vs English and clips long lines to 280 characters", () => {
    expect(langOf("உங்க அப்பா எங்கே?")).toBe("ta");
    expect(langOf("Where is Appa?")).toBe("en");
    expect(clip("x".repeat(400))).toHaveLength(280);
  });
});

describe("deterministic checks on model-pointed moments", () => {
  const list = utterancesOf(conv);
  it("drops low confidence, out-of-range, backwards, far-away and duplicate moments", () => {
    const kept = validMoments(
      [
        { person_index: 1, reply_index: 2, scenario: "asks-for-appa", confidence: 0.9 },
        { person_index: 1, reply_index: 2, scenario: "repeats-question", confidence: 0.9 },
        { person_index: 6, reply_index: 7, scenario: "accuses-of-stealing", confidence: 0.4 },
        { person_index: 7, reply_index: 6, scenario: "accuses-of-stealing", confidence: 0.9 },
        { person_index: 0, reply_index: 9, scenario: "asks-for-appa", confidence: 0.9 },
        { person_index: 8, reply_index: 99, scenario: "asks-for-appa", confidence: 0.9 },
      ],
      list,
    );
    expect(kept).toEqual([{ person_index: 1, reply_index: 2, scenario: "asks-for-appa", confidence: 0.9 }]);
  });
});
