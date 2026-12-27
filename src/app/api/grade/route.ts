import { z } from "zod";
import { getScenario } from "@/content/scenarios";
import { gradeReply, gradeTap } from "@/lib/grading/grade";
import { novaClassify } from "@/lib/grading/nova";
import { buildFeedback } from "@/lib/grading/verdict";
import { dueAt, nextInterval } from "@/lib/schedule";
import { backendAsUser, bearerFrom, json } from "@/lib/server/backend";

const Body = z.object({
  scenario: z.string().regex(/^[a-z0-9-]{2,60}$/),
  lang: z.enum(["ta", "en"]),
  mode: z.enum(["voice", "tap", "text"]),
  reply: z.string().max(2000).optional(),
  tapId: z.string().regex(/^[a-c]$/).optional(),
  shareForReview: z.boolean().default(false),
});

const DAILY_GRADES = Number(process.env.ANBU_DAILY_GRADES ?? 60);

export async function POST(request: Request) {
  const jwt = bearerFrom(request);
  if (!jwt) return json({ error: "sign_in_required" }, 401);

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_request" }, 400);
  const body = parsed.data;
  const scenario = getScenario(body.scenario);
  if (!scenario) return json({ error: "unknown_scenario" }, 404);

  const backend = backendAsUser(jwt);

  // Counts toward the daily quota and proves the token is a live user (anon gets false).
  const quota = await backend.rpc("consume_quota", { p_kind: "grade", p_max: DAILY_GRADES });
  if (quota.error) return json({ error: "sign_in_required" }, 401);
  if (quota.data !== true) return json({ error: "daily_limit" }, 429);

  let result;
  if (body.mode === "tap") {
    result = body.tapId ? gradeTap(scenario, body.tapId) : null;
    if (!result) return json({ error: "invalid_request" }, 400);
  } else {
    if (!body.reply) return json({ error: "invalid_request" }, 400);
    result = await gradeReply(scenario, body.reply, novaClassify);
  }

  const profile = await backend.from("profiles").select("save_transcripts").maybeSingle();
  const keepText = body.mode !== "tap" && (profile.data?.save_transcripts ?? true);

  const insert = await backend
    .from("attempts")
    .insert({
      scenario_slug: scenario.slug,
      lang: body.lang,
      mode: body.mode,
      transcript: keepText ? (body.reply ?? "").slice(0, 1000) : null,
      verdict: result.verdict,
      codes: result.codes,
      confidence: result.confidence,
      abstained: result.abstained,
      grader: result.grader,
      model_id: result.modelId,
      share_for_review: body.shareForReview && result.abstained,
    })
    .select("id")
    .single();
  if (insert.error) return json({ error: "save_failed" }, 500);

  // Spaced review update (as the user; RLS keeps it to their own row).
  const current = await backend
    .from("review_schedule")
    .select("interval_days, passes")
    .eq("scenario_slug", scenario.slug)
    .maybeSingle();
  const interval = nextInterval(current.data?.interval_days ?? 1, result.verdict);
  const now = new Date();
  const row = {
    scenario_slug: scenario.slug,
    interval_days: interval,
    due_at: dueAt(now, result.verdict === "good" ? interval : result.verdict === "unsure" ? 0 : 1).toISOString(),
    passes: (current.data?.passes ?? 0) + (result.verdict === "good" ? 1 : 0),
    updated_at: now.toISOString(),
  };
  if (current.data) await backend.from("review_schedule").update(row).eq("scenario_slug", scenario.slug);
  else await backend.from("review_schedule").insert(row);

  return json({
    attemptId: insert.data.id,
    verdict: result.verdict,
    abstained: result.abstained,
    feedback: buildFeedback(result, scenario, body.lang),
    nextReviewDays: interval,
  });
}
