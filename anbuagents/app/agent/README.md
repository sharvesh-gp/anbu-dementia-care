# Anbu agents (Strands on Amazon Bedrock AgentCore Runtime)

One AgentCore Runtime (`anbu`) hosts four Strands agents. All four use Amazon Nova 2 Lite
(`global.amazon.nova-2-lite-v1:0`, override with `ANBU_MODEL_ID`, Nova family only) at temperature 0
and return typed Pydantic results through Strands structured output.

| Task      | Agent           | Used by                         | Returns                                   |
|-----------|-----------------|---------------------------------|-------------------------------------------|
| `moments` | Moment finder   | Bee connector                   | utterance numbers of practice moments     |
| `grade`   | Reply coach     | `/api/grade`, Bee connector     | rubric codes, understood, confidence      |
| `notes`   | Note writer     | Bee connector                   | short Tamil + English memory notes        |
| `ask`     | Memory answerer | `/api/ask` (Ask Anbu)           | grounded answer + cited note ids          |

Routing is plain code on the `task` field. No model chooses which agent runs.

The app keeps its deterministic layers around every call: harmful-reply rules before the Reply
coach (the model cannot overrule them), medicine/money/emergency fixed replies before the Memory
answerer, and weekday/number/food verification after the Note writer and Memory answerer. The
runtime keeps no state; memory notes stay in the app's Postgres under row-level security.

The execution role carries an explicit Deny on every Bedrock model that is not Amazon Nova
(`agentcore/cdk/lib/cdk-stack.ts`).

## Payload

```json
{ "task": "ask", "input": { "question": "When is Ravi coming?", "lang": "en", "recipient": "Grandma",
  "now_text": "Tuesday 6 pm", "notes": [{ "id": 7, "when": "Tue 10:15 am", "kind": "plan",
  "text_en": "Grandma spoke to Ravi; he will visit on Sunday at 5." }] } }
```

Response: `{"ok": true, "agent": "memory_answerer", "modelId": "...", "result": {...}}` or
`{"ok": false, "error": "..."}` (the app treats any failure as "not sure").

## Run

```bash
cd anbuagents
agentcore dev --agent anbu                 # local server on :8080 (keep running in its own terminal)
agentcore invoke --local --runtime anbu --payload '{"task":"grade","input":{...}}'
(cd app/agent && uv run --with pytest pytest -q tests)   # offline checks (model stubbed); run from app/agent, where pyproject.toml lives
agentcore deploy                            # creates the runtime in ap-south-1 (billable per use)
```

Point the app at it with `ANBU_AGENTCORE_URL=http://localhost:8080/invocations` (local) or
`ANBU_AGENTCORE_RUNTIME_ARN=<arn>` (cloud).
