import { afterEach, describe, expect, it, vi } from "vitest";
import { agentCoreEnabled, invokeAgent } from "@/lib/agentcore/invoke";
import { gradeReply } from "@/lib/grading/grade";
import { novaClassify } from "@/lib/grading/nova";
import { SCENARIOS } from "@/content/scenarios";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function fakeAgent(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("AgentCore client", () => {
  it("is off unless a runtime ARN or local URL is set", () => {
    vi.stubEnv("ANBU_AGENTCORE_RUNTIME_ARN", "");
    vi.stubEnv("ANBU_AGENTCORE_URL", "");
    expect(agentCoreEnabled()).toBe(false);
    vi.stubEnv("ANBU_AGENTCORE_URL", "http://localhost:8080/invocations");
    expect(agentCoreEnabled()).toBe(true);
  });

  it("sends {task, input} and returns the agent result", async () => {
    vi.stubEnv("ANBU_AGENTCORE_URL", "http://localhost:8080/invocations");
    const f = fakeAgent({ ok: true, agent: "reply_coach", modelId: "global.amazon.nova-2-lite-v1:0", result: { a: 1 } });
    const out = await invokeAgent("grade", { reply: "hi" });
    expect(out).toEqual({ result: { a: 1 }, modelId: "global.amazon.nova-2-lite-v1:0", agent: "reply_coach" });
    expect(JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)).toEqual({ task: "grade", input: { reply: "hi" } });
  });

  it("throws when the agent reports failure", async () => {
    vi.stubEnv("ANBU_AGENTCORE_URL", "http://localhost:8080/invocations");
    fakeAgent({ ok: false, error: "ThrottlingException" });
    await expect(invokeAgent("ask", {})).rejects.toThrow("ThrottlingException");
  });

  it("grader abstains when the agent fails, and harmful rules still win without any call", async () => {
    vi.stubEnv("ANBU_AGENTCORE_URL", "http://localhost:8080/invocations");
    const s = SCENARIOS[0];
    const f = fakeAgent({}, 500);
    const unsure = await gradeReply(s, "Let's sit together and have some tea, I am here with you.", novaClassify);
    expect(unsure.verdict).toBe("unsure");
    const harmful = await gradeReply(s, "Don't you remember? I told you.", novaClassify);
    expect(harmful.verdict).toBe("try_again");
    expect(harmful.grader).toBe("rules");
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("grader rejects codes outside the rubric even from the agent", async () => {
    vi.stubEnv("ANBU_AGENTCORE_URL", "http://localhost:8080/invocations");
    fakeAgent({ ok: true, modelId: "m", result: { codes: ["MADE_UP"], understood: true, confidence: 1 } });
    const r = await gradeReply(SCENARIOS[0], "Shall we have tea together?", novaClassify);
    expect(r.verdict).toBe("unsure");
  });
});
