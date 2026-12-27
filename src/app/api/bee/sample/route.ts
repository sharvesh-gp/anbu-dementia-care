import { processWithConsent } from "../../../../../connector/bee-connector";
import { persistPass } from "@/lib/bee/persist";
import { sampleRead } from "@/lib/bee/sample";
import { backendAsUser, bearerFrom, json } from "@/lib/server/backend";

// "Try a sample day": runs a made-up two-voice day through the same pipeline a real Bee day takes, as the
// signed-in user. The household agreement is checked first, exactly as for a real Bee: no agreement, no
// model call. It costs real model calls, so it has its own small daily quota.
export const maxDuration = 120;
const DAILY = Number(process.env.ANBU_DAILY_SAMPLES ?? 3);

export async function POST(request: Request) {
  const jwt = bearerFrom(request);
  if (!jwt) return json({ error: "sign_in_required" }, 401);
  const backend = backendAsUser(jwt);

  // Agreement first, before spending any quota or model call.
  const agreement = await backend.from("bee_consents").select("revoked_at").maybeSingle();
  if (agreement.error) return json({ error: "sign_in_required" }, 401);
  if (!agreement.data || agreement.data.revoked_at) return json({ error: "agreement_required" }, 409);

  const quota = await backend.rpc("consume_quota", { p_kind: "sample", p_max: DAILY });
  if (quota.error) return json({ error: "sign_in_required" }, 401);
  if (quota.data !== true) return json({ error: "daily_limit" }, 429);

  const profile = await backend.from("profiles").select("recipient_name").maybeSingle();
  const recipient = (profile.data?.recipient_name as string | undefined) || "Grandma";
  try {
    const pass = await processWithConsent(backend, recipient, async () => sampleRead());
    const saved = await persistPass(backend, pass.found, pass.notes);
    return json({ ok: true, conversations: pass.list.length, moments: pass.found.length, notes: pass.notes.length, ...saved });
  } catch {
    // Fixed wording only: an error here can quote the sample text it choked on.
    return json({ error: "sample_failed" }, 502);
  }
}
