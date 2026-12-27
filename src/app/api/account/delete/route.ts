import { createServerAdmin } from "@aws-amplifygen3/auth-js/server";
import { backendAsUser, backendUrl, bearerFrom, json, jwtEmail, jwtSubject } from "@/lib/server/backend";

// "Delete my account": removes the sign-in user. Every table references auth."user" with
// ON DELETE CASCADE, so all of the user's rows go with it. The caller must prove the token is
// live (a call as that user) and confirm with the exact phrase.
export async function POST(request: Request) {
  const jwt = bearerFrom(request);
  if (!jwt) return json({ error: "sign_in_required" }, 401);
  const body = await request.json().catch(() => null);
  if (body?.confirm !== "DELETE") return json({ error: "confirmation_required" }, 400);

  const probe = await backendAsUser(jwt).rpc("consume_quota", { p_kind: "grade", p_max: 500 });
  if (probe.error || probe.data === null) return json({ error: "sign_in_required" }, 401);
  const userId = jwtSubject(jwt);
  if (!userId) return json({ error: "sign_in_required" }, 401);
  const demo = (process.env.NEXT_PUBLIC_DEMO_EMAIL ?? "").toLowerCase();
  if (demo && jwtEmail(jwt) === demo) return json({ error: "demo_account" }, 403);

  const admin = createServerAdmin({ baseUrl: `${backendUrl()}/auth` });
  const res = await admin.deleteUser({ userId });
  if (res.error) return json({ error: "delete_failed" }, 500);
  return json({ deleted: true });
}
