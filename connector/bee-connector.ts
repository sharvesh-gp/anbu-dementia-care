// Anbu ⇄ Bee connector. Runs on the caregiver's own computer.
//
// It first verifies the caregiver's unrevoked household agreement in their Anbu account, and only
// then reads their recent Bee conversations through the official Bee CLI (under their own
// `bee login`; the Bee token never leaves the machine). It sends capped conversation transcripts to
// Amazon Bedrock / AgentCore for processing — the Moment finder and Note writer agents run there on
// Amazon Nova — grades the caregiver's real reply with the same grader the app uses, and then stores
// only short notes and the two-line moments in their Anbu account. The transcript is processed off
// the machine but is never stored; without the agreement nothing is read and nothing is sent.
//
//   ANBU_EMAIL=... ANBU_PASSWORD=... AMPLIFY_BACKEND_URL=... AMPLIFY_BACKEND_PUBLISHABLE_KEY=... \
//   AWS_REGION=ap-south-1 npx tsx --require ./scripts/server-only-shim.cjs connector/bee-connector.ts [--fixture file.json] [--dry-run]
//
// --fixture   read conversations from a JSON file shaped like `bee conversations get --json`
//             (for demos and tests when Bee Developer Mode is not available)
// --dry-run   find and grade moments, print them, upload nothing
// --watch     keep running; every --interval seconds (default 300, minimum 30) process the
//             conversations Bee has finished since the last pass. Ctrl+C stops it.
//
// ANBU_BEE_CMD  how to run the Bee CLI (default `bee`). On Windows, where bee.exe may be blocked by
//               an application-control policy: ANBU_BEE_CMD="wsl -d Ubuntu -u root -- bee"

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { getScenario } from "../src/content/scenarios";
import { gradeReply } from "../src/lib/grading/grade";
import { novaClassify } from "../src/lib/grading/nova";
import { clip, findMoments, langOf, utterancesOf, type BeeConversation, type Roles } from "../src/lib/bee/moments";
import { maskNumbers, pseudonymise, toTurns } from "../src/lib/bee/turns";
import { dayUpdate, extractNotes } from "../src/lib/memory/extract";
import { persistPass, type MomentRow, type NoteRow } from "../src/lib/bee/persist";

const args = process.argv.slice(2);
const fixture = args.includes("--fixture") ? args[args.indexOf("--fixture") + 1] : null;
const dryRun = args.includes("--dry-run");
// --watch keeps running: it checks Bee every --interval seconds (default 300, minimum 30) and
// processes conversations that have finished since the last pass. Ctrl+C stops it.
const watch = args.includes("--watch");
const intervalSec = Math.max(30, Number(args.includes("--interval") ? args[args.indexOf("--interval") + 1] : 300) || 300);
const STATE_DIR = join(homedir(), ".anbu");
const STATE = join(STATE_DIR, "bee-state.json");

// The command that runs the Bee CLI. Default `bee`. Set ANBU_BEE_CMD to run it another way, for
// example `wsl -d Ubuntu -u root -- bee` on Windows, where the native bee.exe may be blocked by an
// application-control policy. Words are split on whitespace.
export function beeCommand(env: Record<string, string | undefined> = process.env): [string, string[]] {
  const parts = (env.ANBU_BEE_CMD ?? "").trim().split(/\s+/).filter(Boolean);
  return parts.length ? [parts[0], parts.slice(1)] : ["bee", []];
}

function bee<T>(cmdArgs: string[]): T {
  const [cmd, pre] = beeCommand();
  const out = execFileSync(cmd, [...pre, ...cmdArgs, "--json"], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024, timeout: 60_000 });
  return JSON.parse(out) as T;
}

function loadState(): { cursor?: string; done: number[] } {
  try {
    return JSON.parse(readFileSync(STATE, "utf8"));
  } catch {
    return { done: [] };
  }
}
function saveState(s: { cursor?: string; done: number[] }) {
  mkdirSync(STATE_DIR, { recursive: true, mode: 0o700 });
  writeFileSync(STATE, JSON.stringify({ ...s, done: s.done.slice(-500) }), { mode: 0o600 });
}

const READY = new Set(["COMPLETED", "PROCESSED", "processed", "completed"]);

// Who wears the Bee: the first name on the Bee profile, which is also the label Bee puts on the
// wearer's lines. Read once and kept for --watch. Only called from conversations(), i.e. after the
// household agreement has been verified.
let wearerCache: string | undefined;
function wearerName(): string | undefined {
  if (wearerCache !== undefined) return wearerCache || undefined;
  try {
    wearerCache = String(bee<{ first_name?: string }>(["me"]).first_name ?? "").trim();
  } catch {
    wearerCache = "";
  }
  return wearerCache || undefined;
}

// Who is expected to say what. The app's wording is "while you wear Bee", so by default the wearer
// is the caregiver. ANBU_BEE_WEARER=person if the person being cared for wears it, or "any" to
// switch the check off.
export function rolesFrom(mode: string | undefined = process.env.ANBU_BEE_WEARER): Roles | undefined {
  const m = (mode ?? "caregiver").trim().toLowerCase();
  if (m === "person") return { person: "wearer" };
  if (m === "any" || m === "none") return undefined;
  return { reply: "wearer" };
}

async function conversations(): Promise<{ list: BeeConversation[]; cursor?: string; waiting?: number; wearer?: string }> {
  if (fixture) {
    const data = JSON.parse(readFileSync(fixture, "utf8"));
    return { list: (data.conversations ?? [data.conversation ?? data]).map((c: { conversation?: BeeConversation }) => c.conversation ?? c), wearer: data.wearer_name };
  }
  // Reached only after the household agreement is verified (see processWithConsent).
  try {
    const [cmd, pre] = beeCommand();
    execFileSync(cmd, [...pre, "status"], { stdio: "ignore" });
  } catch {
    throw new Error("Bee CLI is not logged in. Run `bee login` first (needs Bee Developer Mode).");
  }
  const state = loadState();
  // `bee changed` lists changed ids since the cursor (cursor fields may be top-level or under meta).
  const changed = bee<Record<string, unknown>>(state.cursor ? ["changed", "--cursor", state.cursor] : ["changed"]);
  const meta = (changed.meta ?? {}) as Record<string, unknown>;
  const cursor = (changed.next_cursor ?? meta.next_cursor) as string | undefined;
  const rawIds = (changed.conversations ?? []) as (number | { id: number })[];
  const ids = rawIds.map((x) => (typeof x === "number" ? x : x.id)).filter((id) => !state.done.includes(id));
  const { list, complete, waiting } = collectReady(ids, (id) => bee<{ conversation?: BeeConversation }>(["conversations", "get", String(id)]));
  // Only move the cursor forward when every changed conversation was read. A conversation that is
  // still being captured, or past the per-pass cap, is looked at again on the next pass; otherwise
  // it would never be listed again once it finishes and would be lost.
  return { list, cursor: complete ? cursor : undefined, waiting, wearer: wearerName() };
}

const PER_PASS_CAP = 25;

// Reads the changed conversations that have finished. `complete` is false when anything was left
// for a later pass: a conversation still being captured, or more changed ids than the cap.
// `waiting` counts how many are left for a later pass.
// A conversation Bee reports as "not found" has been deleted and will never come back, so it is
// skipped without blocking; any other failure stops the pass.
export function collectReady(
  ids: number[],
  get: (id: number) => { conversation?: BeeConversation },
  cap = PER_PASS_CAP,
): { list: BeeConversation[]; complete: boolean; waiting: number } {
  const list: BeeConversation[] = [];
  let complete = ids.length <= cap;
  let waiting = Math.max(0, ids.length - cap);
  for (const id of ids.slice(0, cap)) {
    let got: { conversation?: BeeConversation };
    try {
      got = get(id);
    } catch (e) {
      const err = e as { stderr?: unknown; stdout?: unknown; message?: unknown };
      if (/not found/i.test(`${err.stderr ?? ""} ${err.stdout ?? ""} ${err.message ?? ""}`)) continue;
      throw e;
    }
    if (got.conversation && READY.has(String(got.conversation.state ?? ""))) list.push(got.conversation);
    else {
      complete = false;
      waiting++;
    }
  }
  return { list, complete, waiting };
}

// Consent gate. Verifies the caregiver's unrevoked household agreement, stored in their own Anbu
// account. Throws when it is missing or revoked, so the caller stops before any Bee read or model
// call.
export async function verifyAgreement(anbu: {
  from: (table: string) => {
    select: (cols: string) => {
      maybeSingle: () => PromiseLike<{ data: { revoked_at?: string | null } | null }>;
    };
  };
}): Promise<void> {
  const agreement = await anbu.from("bee_consents").select("revoked_at").maybeSingle();
  if (!agreement.data || agreement.data.revoked_at) {
    throw new Error(
      "No household agreement. Open Anbu → Bee and complete the agreement before Anbu reads any Bee conversation or sends it to Amazon Bedrock / AgentCore for processing.",
    );
  }
}

export interface ModelDeps {
  extractNotes: typeof extractNotes;
  findMoments: typeof findMoments;
  gradeReply: typeof gradeReply;
  classify: typeof novaClassify;
}
const DEFAULT_DEPS: ModelDeps = { extractNotes, findMoments, gradeReply, classify: novaClassify };


// Verifies consent FIRST, then reads conversations and runs the model over them. Because the
// agreement check precedes `read()` and every `deps` model call, a missing or revoked agreement
// means zero Bee reads and zero model invocations (proven in tests/unit/connector.test.ts).
export async function processWithConsent(
  anbu: Parameters<typeof verifyAgreement>[0],
  recipient: string,
  read: () => Promise<{ list: BeeConversation[]; cursor?: string; waiting?: number; wearer?: string }>,
  deps: ModelDeps = DEFAULT_DEPS,
): Promise<{ list: BeeConversation[]; found: MomentRow[]; notes: NoteRow[]; cursor?: string; waiting: number }> {
  await verifyAgreement(anbu);
  const { list, cursor, waiting = 0, wearer } = await read();
  const found: MomentRow[] = [];
  const notes: NoteRow[] = [];
  for (const c of list) {
    // Neutral voice labels (no real name reaches a model), then one turn per stretch of one voice.
    const utts = toTurns(pseudonymise(utterancesOf(c), wearer));
    for (const n of await deps.extractNotes(utts, recipient)) {
      notes.push({ bee_conversation_id: c.id, happened_at: toIso(n.spoken_at ?? c.start_time), kind: n.kind, text_ta: n.text_ta, text_en: n.text_en });
    }
    for (const m of await deps.findMoments(utts, rolesFrom())) {
      const scenario = getScenario(m.scenario)!;
      const person = utts[m.person_index];
      const reply = utts[m.reply_index];
      const grade = await deps.gradeReply(scenario, reply.text, deps.classify);
      found.push({
        bee_conversation_id: c.id,
        happened_at: toIso(person.spoken_at ?? c.start_time),
        person_line: clip(maskNumbers(person.text.trim())),
        caregiver_line: clip(maskNumbers(reply.text.trim())),
        lang: langOf(person.text + reply.text),
        scenario_slug: scenario.slug,
        verdict: grade.verdict,
        codes: grade.codes,
        confidence: grade.confidence,
      });
    }
  }
  return { list, found, notes, cursor, waiting };
}

// What the app is told about a failed pass. Only fixed wording: an error message can quote the
// data it choked on (a JSON error shows a snippet of its input), and that must never be stored.
export function syncFailure(e: unknown): { last_status: "no_agreement" | "error"; last_message: string } {
  const msg = e instanceof Error ? e.message : String(e);
  if (/^No household agreement/.test(msg)) return { last_status: "no_agreement", last_message: "Household agreement missing or stopped" };
  if (/not logged in/i.test(msg)) return { last_status: "error", last_message: "Bee CLI is not logged in" };
  if (/sign-in failed/i.test(msg)) return { last_status: "error", last_message: "Could not sign in to Anbu" };
  return { last_status: "error", last_message: "Something went wrong reading Bee. See the connector's log." };
}

// One pass: sign in, check consent, read finished Bee conversations, save the results. In --watch
// mode this runs once per interval, signing in afresh each time so a long-running watch never
// holds on to an expired session.
async function runOnce() {
  const recipient = process.env.ANBU_RECIPIENT ?? "Grandma";
  // Authenticate first: the household agreement is stored in the caregiver's own Anbu account. It is
  // then verified BEFORE any Bee conversation is read or sent to a model — for --fixture and
  // --dry-run too, so "no agreement" always means no Bee read and no model call.
  const anbu = createClientFromEnv();
  const signIn = await anbu.auth.signIn.email({ email: process.env.ANBU_EMAIL!, password: anbuPassword() });
  if (signIn.error) throw new Error(`Anbu sign-in failed: ${signIn.error.message}`);

  // Tell the app how this pass went, so the Bee page can show when Anbu last checked. Counts and a
  // fixed message only, never any conversation text. Not for --dry-run or --fixture, which are not
  // a real check of the caregiver's Bee.
  const stamp = async (row: Record<string, unknown>) => {
    if (dryRun || fixture) return;
    await anbu
      .from("bee_sync")
      .upsert({ ...row, last_checked_at: new Date().toISOString(), watch_interval_sec: watch ? intervalSec : null }, { onConflict: "owner_id" });
  };

  let pass;
  try {
    pass = await processWithConsent(anbu, recipient, conversations);
  } catch (e) {
    await stamp(syncFailure(e)).catch(() => {});
    throw e;
  }
  const { list, found, notes, cursor, waiting } = pass;

  if (dryRun) {
    const update = dayUpdate(notes);
    console.log(JSON.stringify({ conversations: list.length, moments: found, notes, update }, null, 2));
    return;
  }

  const { saved, notesSaved, updated, circle } = await persistPass(anbu, found, notes);

  if (!fixture) {
    const state = loadState();
    saveState({ cursor: cursor ?? state.cursor, done: [...state.done, ...list.map((c) => c.id)] });
  }
  await stamp({
    last_status: "ok",
    last_message: null,
    last_conversations: list.length,
    last_moments: found.length,
    last_notes: notes.length,
    waiting,
    ...(list.length > 0 ? { last_new_at: new Date().toISOString() } : {}),
  }).catch(() => {});
  console.log(JSON.stringify({ conversations: list.length, moments: found.length, saved, notes: notes.length, notesSaved, dayUpdate: updated, circle }));
}

async function main() {
  if (!watch) return runOnce();
  let stop = false;
  process.on("SIGINT", () => {
    if (stop) process.exit(130);
    stop = true;
    console.error("Stopping after this pass. Press Ctrl+C again to quit now.");
  });
  console.error(`Watching Bee every ${intervalSec}s${dryRun ? " (dry run, nothing saved)" : ""}. Press Ctrl+C to stop.`);
  while (!stop) {
    console.error(`[${new Date().toISOString()}] checking Bee...`);
    try {
      await runOnce();
    } catch (e) {
      // Keep watching: a missing agreement, a Bee hiccup or a brief network error shouldn't end the loop.
      console.error(`[${new Date().toISOString()}] ${e instanceof Error ? e.message : e}`);
    }
    for (let i = 0; i < intervalSec && !stop; i++) await new Promise((r) => setTimeout(r, 1000));
  }
}

// The Anbu password comes from the environment or, on macOS, from the Keychain item that
// scripts/install-connector.sh creates. It is never written to a file.
function anbuPassword(): string {
  if (process.env.ANBU_PASSWORD) return process.env.ANBU_PASSWORD;
  if (process.platform === "darwin") {
    try {
      return execFileSync("security", ["find-generic-password", "-s", "anbu-connector", "-a", process.env.ANBU_EMAIL!, "-w"], { encoding: "utf8" }).trim();
    } catch {
      /* fall through */
    }
  }
  throw new Error("No Anbu password: set ANBU_PASSWORD or run scripts/install-connector.sh");
}

function toIso(v: number | string | null | undefined): string {
  const n = Number(v);
  return new Date(Number.isFinite(n) && n > 0 ? n : Date.parse(String(v))).toISOString();
}

// Run only when executed directly (not when imported by the unit tests).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}

