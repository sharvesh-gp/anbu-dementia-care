import "server-only";
import { createClient } from "@aws-amplifygen3/backend-client-js";

// A backend client that acts as the calling user: their JWT is forwarded, so every query runs
// as `authenticated` with that user's row-level security. The server never uses service_role.

export function backendUrl(): string {
  const url = process.env.AMPLIFY_BACKEND_URL;
  if (!url) throw new Error("AMPLIFY_BACKEND_URL is not set");
  return url;
}

function publishableKey(): string {
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!key) throw new Error("AMPLIFY_BACKEND_PUBLISHABLE_KEY is not set");
  return key;
}

export function bearerFrom(request: Request): string | null {
  const h = request.headers.get("authorization") ?? "";
  const m = /^Bearer\s+([A-Za-z0-9._~+/=-]{20,4096})$/.exec(h.trim());
  return m ? m[1] : null;
}

export function backendAsUser(jwt: string) {
  return createClient(backendUrl(), publishableKey(), { webTokenProvider: async () => jwt });
}

// The JWT's `sub`, read only after the backend accepted the token in a call made as that user.
function claims(jwt: string): Record<string, unknown> {
  try {
    return JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
  } catch {
    return {};
  }
}
export function jwtSubject(jwt: string): string | null {
  const sub = claims(jwt).sub;
  return typeof sub === "string" ? sub : null;
}
export function jwtEmail(jwt: string): string | null {
  const email = claims(jwt).email;
  return typeof email === "string" ? email.toLowerCase() : null;
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
