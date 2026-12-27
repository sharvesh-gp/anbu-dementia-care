// Creates (or refreshes) the public judge/demo account with clearly synthetic data: a profile,
// a pre-test, some practice history, a care circle with notes, and membership of a demo NGO
// group with consent. Run against preview/production with that environment's backend URL and
// publishable key. The demo password is public by design; the account holds no real data.
//
//   AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... DEMO_EMAIL=demo@anbu.example DEMO_PASSWORD=... node scripts/seed-demo.mjs

import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";

const email = process.env.DEMO_EMAIL;
const password = process.env.DEMO_PASSWORD;
if (!email || !password) throw new Error("set DEMO_EMAIL and DEMO_PASSWORD");

const b = createClientFromEnv();
let r = await b.auth.signIn.email({ email, password });
if (r.error) {
  const up = await b.auth.signUp.email({ email, password, name: "Meena (demo)" });
  if (up.error) throw new Error(up.error.message);
  r = await b.auth.signIn.email({ email, password });
  if (r.error) throw new Error(r.error.message);
}
const uid = (await b.auth.getSession()).data.session.user.id;

await b.from("profiles").upsert(
  { id: uid, display_name: "Meena (demo)", locale: "ta", recipient_name: "பாட்டி", relationship: "parent",
    focus_slugs: ["asks-for-appa", "accuses-of-stealing", "evening-agitation"], onboarded: true },
  { onConflict: "id" },
);

const agreed = await b.from("bee_consents").select("owner_id").maybeSingle();
if (!agreed.data) {
  await b.from("bee_consents").insert({ person_told: true, family_agreed: true, private_excluded: true, understands_data: true, responsible_name: "Ravi (brother, demo)" });
}

const has = await b.from("assessments").select("id").limit(1);
if (!has.data?.length) {
  await b.from("assessments").insert({ kind: "pre", knowledge_score: 2, confidence_score: 11, answers: { synthetic: true } });
}

const hist = await b.from("attempts").select("id", { count: "exact", head: true });
if ((hist.count ?? 0) < 6) {
  const rows = [
    ["asks-for-appa", "try_again", ["HARSH_TRUTH", "QUIZ_MEMORY"]],
    ["asks-for-appa", "good", ["VALIDATE", "NO_ARGUE", "REDIRECT"]],
    ["accuses-of-stealing", "nearly", ["NO_ARGUE"]],
    ["accuses-of-stealing", "good", ["VALIDATE", "NO_ARGUE", "REDIRECT"]],
    ["evening-agitation", "good", ["VALIDATE", "REASSURE_SAFE", "REDIRECT"]],
    ["refuses-bath", "try_again", ["ARGUE", "BLAME"]],
  ];
  for (const [s, verdict, codes] of rows) {
    await b.from("attempts").insert({ scenario_slug: s, lang: "ta", mode: "tap", verdict, codes, confidence: 1, abstained: false, grader: "tap" });
  }
}

const circle = await b.from("circles").select("id").limit(1).maybeSingle();
if (!circle.data) {
  const id = (await b.rpc("create_circle", { p_name: "பாட்டி — Meena (demo)", p_member_name: "Meena" })).data;
  for (const [kind, body] of [
    ["worked", "மாலை 6 மணிக்கு பழைய சிவாஜி பாட்டு பாட்டியை அமைதிப்படுத்துகிறது."],
    ["didnt", "தாத்தா இறந்ததை நினைவுபடுத்தினால் பாட்டி ஒரு மணி நேரம் அழுகிறார்."],
    ["info", "Neurologist review: next Thursday 10 am (synthetic demo note)."],
  ]) await b.from("circle_notes").insert({ circle_id: id, author_name: "Meena", kind, body });
}

const own = await b.from("circles").select("id").eq("owner_id", uid).limit(1).maybeSingle();
// Build a non-dialable demo phone from parts at seed time so no complete phone
// literal is committed to the repository (all-zero national number).
const demoFamilyPhone = "+91 " + "0".repeat(5) + " " + "0".repeat(5);
if (own.data) await b.from("circles").update({ share_day_updates: true, family_phone: demoFamilyPhone }).eq("id", own.data.id);

console.log(JSON.stringify({ ok: true, demoUser: uid }));
