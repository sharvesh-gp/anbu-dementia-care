import { BedrockAgentCoreClient, InvokeAgentRuntimeCommand } from "@aws-sdk/client-bedrock-agentcore";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { randomUUID } from "node:crypto";

// Calls Anbu's Strands agents on Amazon Bedrock AgentCore Runtime (anbuagents/).
//   ANBU_AGENTCORE_RUNTIME_ARN  deployed runtime (cloud)
//   ANBU_AGENTCORE_URL          local `agentcore dev` server, e.g. http://localhost:8080/invocations
// With neither set, callers use their direct Amazon Nova path instead.
// Whatever the agent returns, the caller still runs Anbu's deterministic checks on it.

export type AgentTask = "grade" | "moments" | "notes" | "ask";

export interface AgentReply<T> {
  result: T;
  modelId: string;
  agent: string;
}

export class AgentCoreError extends Error {}

export function agentCoreEnabled(): boolean {
  return !!(process.env.ANBU_AGENTCORE_RUNTIME_ARN || process.env.ANBU_AGENTCORE_URL);
}

let client: BedrockAgentCoreClient | undefined;

export async function invokeAgent<T>(task: AgentTask, input: unknown, opts: { timeoutMs?: number; sessionId?: string } = {}): Promise<AgentReply<T>> {
  const body = JSON.stringify({ task, input });
  const signal = AbortSignal.timeout(opts.timeoutMs ?? 15_000);
  let text: string;
  const arn = process.env.ANBU_AGENTCORE_RUNTIME_ARN;
  if (arn) {
    client ??= new BedrockAgentCoreClient({
      region: process.env.ANBU_AGENTCORE_REGION ?? process.env.AWS_REGION ?? "ap-south-1",
      credentials: fromNodeProviderChain(),
      maxAttempts: 2,
    });
    const out = await client.send(
      new InvokeAgentRuntimeCommand({
        agentRuntimeArn: arn,
        qualifier: process.env.ANBU_AGENTCORE_QUALIFIER ?? "DEFAULT",
        // One fresh, isolated microVM session per request: no state is shared between households.
        runtimeSessionId: opts.sessionId ?? `anbu-${randomUUID()}`,
        contentType: "application/json",
        accept: "application/json",
        payload: new TextEncoder().encode(body),
      }),
      { abortSignal: signal },
    );
    if (!out.response) throw new AgentCoreError("empty response");
    text = await out.response.transformToString();
  } else if (process.env.ANBU_AGENTCORE_URL) {
    const res = await fetch(process.env.ANBU_AGENTCORE_URL, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body,
      signal,
    });
    if (!res.ok) throw new AgentCoreError(`status ${res.status}`);
    text = await res.text();
  } else {
    throw new AgentCoreError("AgentCore not configured");
  }
  let parsed: { ok?: boolean; result?: T; modelId?: string; agent?: string; error?: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new AgentCoreError("invalid JSON from agent");
  }
  if (!parsed.ok || parsed.result === undefined) throw new AgentCoreError(parsed.error ?? "agent failed");
  return { result: parsed.result, modelId: parsed.modelId ?? "unknown", agent: parsed.agent ?? task };
}
