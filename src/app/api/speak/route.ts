import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { z } from "zod";
import { backendAsUser, bearerFrom, json } from "@/lib/server/backend";

// Reads an English answer aloud with Amazon Polly (neural voice Kajal, en-IN). Tamil is read by
// the device's own Tamil voice in the browser, because Polly has no Tamil voice.
const Body = z.object({ text: z.string().min(1).max(500) });
let polly: PollyClient | undefined;

export async function POST(request: Request) {
  const jwt = bearerFrom(request);
  if (!jwt) return json({ error: "sign_in_required" }, 401);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_request" }, 400);
  const quota = await backendAsUser(jwt).rpc("consume_quota", { p_kind: "ask", p_max: Number(process.env.ANBU_DAILY_ASKS ?? 80) * 2 });
  if (quota.error) return json({ error: "sign_in_required" }, 401);
  if (quota.data !== true) return json({ error: "daily_limit" }, 429);
  polly ??= new PollyClient({ region: process.env.POLLY_REGION ?? process.env.BEDROCK_REGION ?? "ap-south-1", credentials: fromNodeProviderChain() });
  const out = await polly.send(new SynthesizeSpeechCommand({ Engine: "neural", VoiceId: "Kajal", LanguageCode: "en-IN", OutputFormat: "mp3", Text: parsed.data.text }));
  const bytes = await out.AudioStream!.transformToByteArray();
  return new Response(Buffer.from(bytes), { headers: { "content-type": "audio/mpeg", "cache-control": "no-store" } });
}
