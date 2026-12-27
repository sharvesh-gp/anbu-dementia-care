"use client";
import { createClient } from "@aws-amplifygen3/backend-client-js";

let client: ReturnType<typeof createClient> | undefined;

export function backend() {
  if (!client) {
    client = createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!);
  }
  return client;
}

// Fresh JWT for calling our own /api routes (the backend issues no refresh token; mint per call).
export async function accessToken(): Promise<string | null> {
  const { data } = await backend().auth.getSession();
  return data?.session?.access_token ?? null;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<{ ok: boolean; status: number; data: T }> {
  const token = await accessToken();
  const res = await fetch(path, {
    ...init,
    headers: {
      ...(init.body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(init.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T;
  return { ok: res.ok, status: res.status, data };
}
