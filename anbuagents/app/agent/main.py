"""AgentCore Runtime entrypoint for Anbu.

One runtime hosts four Strands agents on Amazon Nova 2 Lite. The caller names the agent in
`task`; routing is plain code, so no model decides which agent runs.

Payload: {"task": "grade" | "moments" | "notes" | "ask", "input": {...}}
Returns: {"ok": true, "agent": ..., "modelId": ..., "result": {...}} or {"ok": false, "error": ...}

Anbu keeps no conversation state in the runtime: memory notes live in the app's database
under row-level security, and the app sends only the notes a question needs.
"""

import asyncio

from bedrock_agentcore.runtime import BedrockAgentCoreApp

from agents import run_task

app = BedrockAgentCoreApp()
log = app.logger


@app.entrypoint
async def invoke(payload, context):
    if not isinstance(payload, dict):
        return {"ok": False, "error": "payload must be a JSON object"}
    task = payload.get("task")
    log.info("anbu task=%s session=%s", task, getattr(context, "session_id", None))
    # Never log the input: it carries household conversation text.
    return await asyncio.to_thread(run_task, str(task), payload.get("input"))


if __name__ == "__main__":
    app.run()
