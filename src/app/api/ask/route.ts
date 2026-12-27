import { z } from "zod";
import { answerQuestion, type MemoryNote } from "@/lib/memory/ask";
import { backendAsUser, bearerFrom, json } from "@/lib/server/backend";

// The elder asks a question; Anbu answers only from the care circle's memory notes (read as the
// signed-in user, so row-level security applies), with the times the answer came from.
const Body = z.object({ question: z.string().min(1).max(600), lang: z.enum(["ta", "en"]) });
const DAILY = Number(process.env.ANBU_DAILY_ASKS ?? 80);

export async function POST(request: Request) {
  const jwt = bearerFrom(request);
  if (!jwt) return json({ error: "sign_in_required" }, 401);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_request" }, 400);

  const backend = backendAsUser(jwt);
  const quota = await backend.rpc("consume_quota", { p_kind: "ask", p_max: DAILY });
  if (quota.error) return json({ error: "sign_in_required" }, 401);
  if (quota.data !== true) return json({ error: "daily_limit" }, 429);

  const [circle, profile] = await Promise.all([
    backend.from("circles").select("id, family_phone").limit(1).maybeSingle(),
    backend.from("profiles").select("display_name, recipient_name").maybeSingle(),
  ]);
  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
  const notes = circle.data
    ? ((await backend.from("memories").select("id, happened_at, kind, text_ta, text_en").eq("circle_id", circle.data.id).gte("happened_at", since).order("happened_at", { ascending: false }).limit(120)).data as MemoryNote[]) ?? []
    : [];

  const { lang, question } = parsed.data;
  const family = profile.data?.display_name ?? (lang === "ta" ? "குடும்பத்தினர்" : "your family");
  const result = await answerQuestion(question, notes, { lang, family, recipient: profile.data?.recipient_name ?? "Grandma" });
  return json({ ...result, familyPhone: circle.data?.family_phone ?? null });
}
