// Creates a clearly synthetic local demo account for the story video: caregiver "Dev", Grandma,
// some practice history, a care circle with notes, and the household agreement. Local only.
//   DEMO_EMAIL=video-demo@anbu.example DEMO_PASSWORD=... AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... node video/seed-video-demo.mjs
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
const email = process.env.DEMO_EMAIL, password = process.env.DEMO_PASSWORD;
if (!email || !password) throw new Error("set DEMO_EMAIL and DEMO_PASSWORD");
const b = createClientFromEnv();
let r = await b.auth.signIn.email({ email, password });
if (r.error) {
  const up = await b.auth.signUp.email({ email, password, name: "Dev (demo)" });
  if (up.error) throw new Error(up.error.message);
  r = await b.auth.signIn.email({ email, password });
  if (r.error) throw new Error(r.error.message);
}
const uid = (await b.auth.getSession()).data.session.user.id;
await b.from("profiles").upsert({ id: uid, display_name: "Dev", locale: "en", recipient_name: "Grandma", relationship: "grandparent",
  focus_slugs: ["asks-for-appa", "accuses-of-stealing", "repeats-question"], onboarded: true }, { onConflict: "id" });
if (!(await b.from("bee_consents").select("owner_id").maybeSingle()).data)
  await b.from("bee_consents").insert({ person_told: true, family_agreed: true, private_excluded: true, understands_data: true, responsible_name: "Dev" });
if (!(await b.from("assessments").select("id").limit(1)).data?.length)
  await b.from("assessments").insert({ kind: "pre", knowledge_score: 2, confidence_score: 11, answers: { synthetic: true } });
if (((await b.from("attempts").select("id", { count: "exact", head: true })).count ?? 0) < 6) {
  for (const [s, verdict, codes] of [
    ["asks-for-appa", "try_again", ["HARSH_TRUTH", "QUIZ_MEMORY"]], ["asks-for-appa", "good", ["VALIDATE", "NO_ARGUE", "REDIRECT"]],
    ["accuses-of-stealing", "nearly", ["NO_ARGUE"]], ["accuses-of-stealing", "good", ["VALIDATE", "NO_ARGUE", "REDIRECT"]],
    ["repeats-question", "nearly", ["SIMPLE"]], ["repeats-question", "good", ["SIMPLE", "REASSURE_SAFE", "NO_ARGUE"]],
  ]) await b.from("attempts").insert({ scenario_slug: s, lang: "en", mode: "tap", verdict, codes, confidence: 1, abstained: false, grader: "tap" });
}
let circle = (await b.from("circles").select("id").eq("owner_id", uid).limit(1).maybeSingle()).data;
if (!circle) {
  const id = (await b.rpc("create_circle", { p_name: "Grandma's circle", p_member_name: "Dev" })).data;
  for (const [kind, body] of [
    ["worked", "Playing her old film songs at six in the evening calms Grandma."],
    ["didnt", "Reminding her that Grandpa has passed away upsets her for an hour."],
    ["info", "Doctor visit on Thursday at 10 in the morning."],
  ]) await b.from("circle_notes").insert({ circle_id: id, author_name: "Dev", kind, body });
  circle = { id };
}
await b.from("circles").update({ share_day_updates: true }).eq("id", circle.id);
console.log(JSON.stringify({ ok: true, user: uid.slice(0, 8) }));
