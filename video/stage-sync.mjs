// Re-stages the demo account's bee_sync row as "just checked" so the Bee page screenshot shows a healthy
// listening state. The demo account has no real Bee, so this row is staged by hand (disclosed in the film notes).
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
const b = createClientFromEnv();
const r = await b.auth.signIn.email({ email: process.env.DEMO_EMAIL, password: process.env.DEMO_PASSWORD });
if (r.error) throw new Error(r.error.message);
const now = Date.now();
const row = { last_checked_at: new Date(now - 60_000).toISOString(), last_new_at: new Date(now - 4 * 60_000).toISOString(), watch_interval_sec: 300 };
const u = await b.from("bee_sync").update(row).select("last_checked_at");
console.log(u.error ? "ERR " + u.error.message : "updated rows: " + (u.data?.length ?? 0));
