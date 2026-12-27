import { createClient } from "@aws-amplifygen3/backend-client-js";
import { json } from "@/lib/server/backend";

// Liveness check for the uptime monitor. It touches the database (an anonymous read that RLS
// answers with no rows) so the Amplify Basic plan never sees 7 days of backend inactivity.
export async function GET() {
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) return json({ ok: false, reason: "backend_not_configured" }, 503);
  const started = Date.now();
  const res = await createClient(url, key).rpc("health_ping");
  const ok = !res.error && res.data === true;
  return json({ ok, db_ms: Date.now() - started }, ok ? 200 : 503);
}
