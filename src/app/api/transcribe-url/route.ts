import { SignatureV4 } from "@smithy/signature-v4";
import { Sha256 } from "@aws-crypto/sha256-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { backendAsUser, bearerFrom, json } from "@/lib/server/backend";

// Presigns a 5-minute Amazon Transcribe streaming WebSocket URL for the signed-in user.
// The browser streams microphone audio directly to Transcribe; audio never passes through
// or is stored by Anbu.

const LANGS = { ta: "ta-IN", en: "en-IN" } as const;
const DAILY = Number(process.env.ANBU_DAILY_TRANSCRIBE ?? 60);

export async function GET(request: Request) {
  const jwt = bearerFrom(request);
  if (!jwt) return json({ error: "sign_in_required" }, 401);
  const lang = new URL(request.url).searchParams.get("lang");
  if (lang !== "ta" && lang !== "en") return json({ error: "invalid_request" }, 400);

  const quota = await backendAsUser(jwt).rpc("consume_quota", { p_kind: "transcribe", p_max: DAILY });
  if (quota.error) return json({ error: "sign_in_required" }, 401);
  if (quota.data !== true) return json({ error: "daily_limit" }, 429);

  const region = process.env.TRANSCRIBE_REGION ?? process.env.BEDROCK_REGION ?? "ap-south-1";
  const signer = new SignatureV4({
    service: "transcribe",
    region,
    credentials: fromNodeProviderChain(),
    sha256: Sha256,
  });
  const host = `transcribestreaming.${region}.amazonaws.com:8443`;
  const signed = await signer.presign(
    {
      method: "GET",
      protocol: "wss:",
      hostname: `transcribestreaming.${region}.amazonaws.com`,
      port: 8443,
      path: "/stream-transcription-websocket",
      headers: { host },
      query: {
        "language-code": LANGS[lang],
        "media-encoding": "pcm",
        "sample-rate": "16000",
      },
    },
    { expiresIn: 300 },
  );
  const qs = new URLSearchParams(signed.query as Record<string, string>).toString();
  return json({ url: `wss://${host}${signed.path}?${qs}`, sampleRate: 16000, languageCode: LANGS[lang] });
}
