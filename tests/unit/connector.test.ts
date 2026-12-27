import { sampleRead } from "@/lib/bee/sample";
import { describe, expect, it, vi } from "vitest";
import { beeCommand, collectReady, processWithConsent, verifyAgreement, type ModelDeps } from "../../connector/bee-connector";
import type { BeeConversation } from "../../src/lib/bee/moments";

// A minimal Anbu client stub: only the household-agreement lookup the gate uses.
// `data` is the row `bee_consents` returns (null = no agreement; revoked_at set = revoked).
function anbuWithConsent(data: { revoked_at?: string | null } | null) {
  return {
    from: () => ({
      select: () => ({ maybeSingle: async () => ({ data }) }),
    }),
  };
}

const CONVERSATION: BeeConversation = {
  id: 1,
  start_time: 0,
  state: "COMPLETED",
  transcriptions: [{ realtime: false, utterances: [{ speaker: "grandma", text: "Where is grandpa?", spoken_at: 0 }] }],
};

// Model deps are spies, so "the model was invoked" is exactly "a spy was called".
function spyDeps(): ModelDeps & { extractNotes: ReturnType<typeof vi.fn>; findMoments: ReturnType<typeof vi.fn> } {
  return {
    extractNotes: vi.fn(async () => []),
    findMoments: vi.fn(async () => []),
    gradeReply: vi.fn(async () => ({ verdict: "unsure", codes: [], confidence: 0 })),
    classify: vi.fn(async () => ({ codes: [], confidence: 0 })),
  } as unknown as ModelDeps & { extractNotes: ReturnType<typeof vi.fn>; findMoments: ReturnType<typeof vi.fn> };
}

describe("Bee connector consent gate", () => {
  it("verifyAgreement throws when the agreement is missing", async () => {
    await expect(verifyAgreement(anbuWithConsent(null))).rejects.toThrow(/household agreement/i);
  });

  it("verifyAgreement throws when the agreement is revoked", async () => {
    await expect(verifyAgreement(anbuWithConsent({ revoked_at: "2026-01-01T00:00:00.000Z" }))).rejects.toThrow(/household agreement/i);
  });

  it("verifyAgreement resolves for an unrevoked agreement", async () => {
    await expect(verifyAgreement(anbuWithConsent({ revoked_at: null }))).resolves.toBeUndefined();
  });

  it("makes zero Bee reads and zero model calls when the agreement is MISSING", async () => {
    const deps = spyDeps();
    const read = vi.fn(async () => ({ list: [CONVERSATION], cursor: undefined }));
    await expect(processWithConsent(anbuWithConsent(null), "Grandma", read, deps)).rejects.toThrow(/household agreement/i);
    expect(read).not.toHaveBeenCalled();
    expect(deps.extractNotes).not.toHaveBeenCalled();
    expect(deps.findMoments).not.toHaveBeenCalled();
  });

  it("makes zero Bee reads and zero model calls when the agreement is REVOKED", async () => {
    const deps = spyDeps();
    const read = vi.fn(async () => ({ list: [CONVERSATION], cursor: undefined }));
    await expect(
      processWithConsent(anbuWithConsent({ revoked_at: "2026-01-01T00:00:00.000Z" }), "Grandma", read, deps),
    ).rejects.toThrow(/household agreement/i);
    expect(read).not.toHaveBeenCalled();
    expect(deps.extractNotes).not.toHaveBeenCalled();
    expect(deps.findMoments).not.toHaveBeenCalled();
  });

  it("reads and runs the model only after an unrevoked agreement is verified", async () => {
    const deps = spyDeps();
    const read = vi.fn(async () => ({ list: [CONVERSATION], cursor: "c1" }));
    const out = await processWithConsent(anbuWithConsent({ revoked_at: null }), "Grandma", read, deps);
    expect(read).toHaveBeenCalledOnce();
    expect(deps.extractNotes).toHaveBeenCalledOnce();
    expect(deps.findMoments).toHaveBeenCalledOnce();
    expect(out.cursor).toBe("c1");
    expect(out.found).toEqual([]);
    expect(out.notes).toEqual([]);
  });
});

describe("Bee CLI command (ANBU_BEE_CMD)", () => {
  it("defaults to plain `bee`", () => {
    expect(beeCommand({})).toEqual(["bee", []]);
    expect(beeCommand({ ANBU_BEE_CMD: "   " })).toEqual(["bee", []]);
  });
  it("runs the Bee CLI through WSL when asked", () => {
    expect(beeCommand({ ANBU_BEE_CMD: "wsl -d Ubuntu -u root -- bee" })).toEqual(["wsl", ["-d", "Ubuntu", "-u", "root", "--", "bee"]]);
  });
});

describe("collectReady (which Bee conversations a pass may move past)", () => {
  const conv = (id: number, state: string) => ({ conversation: { id, start_time: 0, state } as BeeConversation });

  it("takes finished conversations and is complete", () => {
    const r = collectReady([1, 2], (id) => conv(id, "COMPLETED"));
    expect(r.list.map((c) => c.id)).toEqual([1, 2]);
    expect(r.complete).toBe(true);
  });
  it("is NOT complete while a conversation is still being captured, so the cursor must not advance", () => {
    const r = collectReady([1, 2], (id) => conv(id, id === 2 ? "CAPTURING" : "COMPLETED"));
    expect(r.list.map((c) => c.id)).toEqual([1]);
    expect(r.complete).toBe(false);
    expect(r.waiting).toBe(1);
  });
  it("is NOT complete when more conversations changed than the per-pass cap", () => {
    const get = vi.fn((id: number) => conv(id, "COMPLETED"));
    const r = collectReady([1, 2, 3], get, 2);
    expect(get).toHaveBeenCalledTimes(2);
    expect(r.list).toHaveLength(2);
    expect(r.complete).toBe(false);
    expect(r.waiting).toBe(1);
  });
  it("skips a deleted (not found) conversation without blocking", () => {
    const r = collectReady([1, 2], (id) => {
      if (id === 1) throw Object.assign(new Error("Command failed"), { stderr: "Conversation not found" });
      return conv(id, "COMPLETED");
    });
    expect(r.list.map((c) => c.id)).toEqual([2]);
    expect(r.complete).toBe(true);
  });
  it("lets any other failure stop the pass", () => {
    expect(() => collectReady([1], () => { throw new Error("network down"); })).toThrow("network down");
  });
  it("treats a conversation with no body as not ready", () => {
    const r = collectReady([1], () => ({}));
    expect(r.list).toEqual([]);
    expect(r.complete).toBe(false);
  });
});

describe("sample day", () => {
  const IST = (ms: number) => new Date(ms + 330 * 60_000).toISOString().slice(0, 10);
  it("is three made-up conversations whose times are re-based to the day asked for", () => {
    const now = Date.parse("2027-03-09T10:00:00Z");
    const { list, wearer } = sampleRead(now);
    expect(list).toHaveLength(3);
    expect(wearer).toBe("Dev");
    for (const c of list) expect(IST(Number(c.start_time))).toBe(IST(now));
    expect(new Set(list.map((c) => c.id)).size).toBe(3);
  });
  it("lands on the same times when asked twice on one day, so nothing is saved twice", () => {
    const a = sampleRead(Date.parse("2027-03-09T03:00:00Z")), b = sampleRead(Date.parse("2027-03-09T17:00:00Z"));
    expect(a.list.map((c) => c.start_time)).toEqual(b.list.map((c) => c.start_time));
  });
});
