# Anbu (அன்பு) — practise the hard moments of dementia care

Family caregivers practise, out loud in **Tamil or English**, what to say when the person they care for keeps asking for someone who isn't there, accuses them of stealing, refuses a bath or tries to leave at night. They get one kind correction written by trainers, a care circle for the family, and an NGO view that shows only consented, anonymous totals.

Built for the AWS Builder Center **Amplify Your Ideas** hackathon (#social-good, health). Independent project; not affiliated with AWS, Amazon, WHO or any NGO. Full specification: [`ANBU.md`](ANBU.md).

> Practice tool, not medical advice. Scenario content is marked *draft* until reviewed by an NGO trainer or clinician.

## What runs where

| Piece | AWS service |
|---|---|
| Web app (Next.js 16), CDN, firewall | **AWS Amplify Gen 3** hosting, Basic (free) plan, Mumbai `ap-south-1` |
| Sign-in, PostgreSQL, Data API, row-level security | **Amplify Gen 3 backend** |
| Spoken answers → text (Tamil `ta-IN`, Indian English `en-IN`) | **Amazon Transcribe** streaming, straight from the browser via a presigned URL; audio never stored |
| AI agents: Moment finder, Reply coach, Note writer, Memory answerer | Four **Strands Agents** (`anbuagents/`) written for **Amazon Bedrock AgentCore Runtime** and tested offline and on the local `agentcore dev` server. **Status:** the first cloud deployment of the app calls Amazon Nova directly with the same prompts and checks; deploying the agents to AgentCore is the next step (`ANBU_AGENTCORE_RUNTIME_ARN` switches the app over). |
| Model for every agent | **Amazon Nova 2 Lite** (Nova family only: the AgentCore execution role has an explicit IAM Deny on any other Bedrock model, and the app's own role allows only Nova 2 Lite; chosen by `evals/`) |
| Project website | **Amazon S3 + CloudFront** (`site/`, `infra/site/`) |
| English voice for scenarios | **Amazon Polly** neural `Kajal` (en-IN), pre-rendered to static files |
| Tamil voice | Human recordings (Polly has no Tamil voice) — see `docs/TAMIL_VOICE_GUIDE.md` |
| Real moments from the day (primary) | **Amazon Bee** wearable, after an unrevoked household agreement, + Bee CLI on the caregiver's computer (`connector/`); capped transcripts are sent to Amazon Bedrock / AgentCore for processing, and only short notes and two-line moments are stored |

```mermaid
flowchart LR
  B[Browser] -->|static pages + audio| H[Amplify Hosting / CDN]
  B -->|user JWT, RLS| P[(Amplify Postgres)]
  B -->|/api/grade, /api/transcribe-url| S[Next.js server routes]
  B -->|presigned WebSocket, audio| T[Amazon Transcribe]
  S -->|InvokeAgentRuntime| A[AgentCore Runtime<br/>4 Strands agents]
  A --> N[Amazon Nova 2 Lite]
  S -->|as the user| P
  Polly[Amazon Polly] -.render script.-> H
```

## How grading works
1. Reply is sanitised (numbers masked, 1,000-character cap).
2. **Rule layer** (Tamil + English patterns) catches clearly harmful replies ("ஞாபகம் இல்லையா?", "I told you", threats). Decisive; no model call.
3. The **Reply coach** agent (Strands on AgentCore, Amazon Nova) returns only rubric codes + confidence through a forced tool call, validated with Zod. It writes nothing the user reads.
4. Low confidence, not understood, or model error → **"unsure"**: the app asks to try again, and (with consent) sends the answer to the trainer review queue.
5. Codes → verdict → reviewed coaching text for that scenario and language.

Evaluation (`evals/RESULTS.md`, 60 author-labelled replies, 8 Dec 2026): the Reply coach agent (Nova 2 Lite) scored 98.3% overall, 100% Tamil, 100% of harmful replies caught and none graded "good", identically in 3 runs. The same model called directly scored 90–93%.

## Try it without a Bee
Sign up, open the **Bee** page, complete the household agreement, then press **Run a sample day**. A made-up, two-voice day (Dev and Grandma, no real person) goes through exactly the steps a real Bee day takes: the agreement check first, then Amazon Nova finds the hard moments and grades the caregiver's reply, then only short notes and two-line moments are saved. It has a small daily limit because it makes real model calls. Without the agreement it does nothing.

## Bee connector (optional)
```bash
bee login                                         # once; needs Bee Developer Mode
ANBU_EMAIL=you@example.com ANBU_PASSWORD=... AMPLIFY_BACKEND_URL=<app backend> AMPLIFY_BACKEND_PUBLISHABLE_KEY=<key> \
AWS_REGION=ap-south-1 npx tsx --require ./scripts/server-only-shim.cjs connector/bee-connector.ts
# demo without a Bee:  ... connector/bee-connector.ts --fixture connector/fixtures/day-with-grandma.json [--dry-run]
# keep running, checking Bee every 5 minutes:  ... connector/bee-connector.ts --watch [--interval 300] [--dry-run]
# Windows, where bee.exe may be blocked by an app-control policy, run the Bee CLI inside WSL:
#   ANBU_BEE_CMD="wsl -d Ubuntu -u root -- bee" ... connector/bee-connector.ts --watch
```
`--watch` only moves forward past a conversation once Bee has finished it, so a conversation that is still being captured is picked up on a later pass.
**Windows, one step:** `powershell -ExecutionPolicy Bypass -File scripts\watch-connector.ps1 -Email you@example.com` asks for your Anbu password (kept in memory only, never in a file), points the connector at WSL's `bee`, and runs `--watch`. Nothing is installed or scheduled. The **Bee** page then shows "Listening: the connector checks your Bee every N min", and new moments appear there by themselves.

**Voices.** Bee labels the wearer's lines with their first name, so the connector replaces the real names in Bee's voice labels with `wearer` / `other_N` before any model sees a line (a name someone says out loud in the conversation is not changed), and joins the short lines Bee splits one reply into. By default the wearer is the caregiver; set `ANBU_BEE_WEARER=person` if the person being cared for wears the Bee, or `any` to turn the role check off. Numbers of four or more digits (OTPs, PINs, phone and account numbers) are masked in the lines Anbu stores.

After each real pass (not `--dry-run` or `--fixture`) the connector writes a small status row, counts and a fixed message only, which the **Bee** page shows as "Bee sync": when Anbu last checked, what the last pass found, how many conversations are still being captured, and a warning if a `--watch` connector has gone quiet.
The connector signs in to Anbu and verifies the unrevoked household agreement **before** it reads any Bee conversation or sends anything to a model — with `--fixture` and `--dry-run` too. Without the agreement it reads nothing and sends nothing. Capped transcripts are then sent to Amazon Bedrock / AgentCore for processing; only the short notes and two-line moments are stored. The Bee access token never leaves the computer.
A public **How it works** page (`/how-it-works`) explains the story, an interactive architecture diagram, the Bee flow, safety controls and the model evaluation, in Tamil and English.

## Agents (AgentCore + Strands)
```bash
cd anbuagents && agentcore dev --agent anbu            # local runtime on :8080 (keep running in its own terminal)
echo 'ANBU_AGENTCORE_URL=http://localhost:8080/invocations' >> ../.env.local
(cd app/agent && uv run --with pytest pytest -q tests)  # offline agent checks (model stubbed); run from app/agent, where pyproject.toml lives
agentcore deploy                                        # cloud runtime (ap-south-1); then set ANBU_AGENTCORE_RUNTIME_ARN
```
The offline agent checks run from `anbuagents/app/agent`, where the agent's
`pyproject.toml` lives; running `uv` from `anbuagents` does not install the agent
dependencies and the collection fails with `ModuleNotFoundError: No module named
'pydantic'`. The `agentcore dev` server must stay running in a separate terminal
for the app's end-to-end checks. See `anbuagents/app/agent/README.md` for the
payloads.

## Run locally
Prerequisites: Node 22.12+, Docker, AWS CLI v2.43+ (`aws amplifygen3`), AWS credentials with Bedrock, Transcribe and Polly access in `ap-south-1`.

```bash
npm ci
AWS_REGION=ap-south-1 aws amplifygen3 local run   # starts Postgres/auth/Data API in Docker, applies migrations, runs next dev
# open http://localhost:3000
```

Useful commands:
```bash
npx vitest run                                   # 92 unit tests (rules, verdicts, schedule, Bee consent gate, content integrity)
AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local \
  APP_URL=http://localhost:3000 CHECK_PASSWORD="$(openssl rand -base64 18)" \
  node scripts/check-e2e.mjs                     # 63 end-to-end API + row-level-security checks, cleans up its users
AWS_REGION=ap-south-1 npx tsx --require ./scripts/server-only-shim.cjs evals/run.ts   # Nova model evaluation
npx tsx scripts/render-audio.ts                  # Polly → public/audio + manifest (add Tamil mp3s, then --manifest-only)
aws amplifygen3 local db lint --schema public,private
```

## Deploy (your account)
1. *Optional, and not needed for a first deploy:* `cd anbuagents && agentcore deploy` → note the runtime ARN (`agentcore status`). Without it the app calls Amazon Nova directly.
2. Read [`infra/setup-cloud.sh`](infra/setup-cloud.sh): it creates two least-privilege IAM roles (logs, Amplify backend connect, invoke only the Anbu runtime, Transcribe streaming) and the Amplify app in Mumbai, then sets environment variables.
   `AWS_PROFILE=default ./infra/setup-cloud.sh`   (add `ANBU_AGENTCORE_RUNTIME_ARN=<arn>` if you did step 1)
3. `aws amplifygen3 deploy` → preview URL. Run `scripts/check-e2e.mjs` against preview, then `scripts/seed-demo.mjs` for the judge account.
4. `aws amplifygen3 deploy --env production` once preview is checked.
5. Project website: `AWS_PROFILE=default ANBU_LIVE_URL=<production URL> ./infra/site/deploy-site.sh` (S3 + CloudFront).
6. Set repository variable `ANBU_APP_URL`; `.github/workflows/uptime.yml` pings `/api/health` twice a day so the free plan never pauses the backend for inactivity, and fails if the app is down.

If the backend is ever paused: `aws amplifygen3 backend resume --env production`.

## Privacy
- Data stored in AWS Mumbai. Audio never stored. Transcripts stored only while "Save my answers" is on.
- **Bee processing vs storage.** The connector first checks the unrevoked household agreement in the caregiver's Anbu account; without it, no Bee conversation is read and nothing is sent. With it, capped conversation transcripts (up to 300 utterances each) are **sent to Amazon Bedrock / AgentCore for processing** by the Note writer and Moment finder. Only the resulting short notes and two-line moments are **stored** in Anbu; the transcript is processed off the computer but is never stored by Anbu. The default Region is `ap-south-1` (Mumbai), from `BEDROCK_REGION`/`AWS_REGION` in the connector. Retention and request logging of the transcript on the Bedrock / AgentCore side are **[UNVERIFIED]**: the code sets neither.
- Grading may be processed (not stored) in another AWS Region through the Nova 2 Lite global inference profile; set `AI_MODEL_ID=apac.amazon.nova-pro-v1:0` to keep it in Asia-Pacific.
- Family sees only circle notes; NGO trainers see only aggregates of members who opted in (minimum 3), plus answers a member chose to share for review. Wellbeing check-ins are never shared.
- "Delete my account" removes the user and, by cascade, every row they own.

## Repository
```
ANBU.md                 specification
migrations/             schema, grants, row-level security, functions
src/content/            scenarios (ta/en), rubric, assessments, audio manifest
src/lib/grading/        rules, Nova classifier, verdicts
src/app/                pages and /api routes
scripts/                Polly render, e2e/RLS check, demo seed
evals/                  labelled replies, runner, results
infra/                  least-privilege IAM role and cloud setup
docs/                   proof of Amplify skill install, screenshots, article, video script, voice guide
```

## Licence
[MIT](LICENSE), an OSI-approved open source licence, for everything in this repository: code, scenario text, prompts and docs.
