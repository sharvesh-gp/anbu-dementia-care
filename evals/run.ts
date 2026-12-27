// Runs the full grader (rules → Nova → abstain) over evals/replies.json for each Nova model and
// writes evals/results.json + a markdown table. Amazon Nova models only.
//   AWS_REGION=ap-south-1 npx tsx evals/run.ts
// Through the Reply coach agent instead (local agentcore dev server):
//   ANBU_AGENTCORE_URL=http://localhost:8080/invocations EVAL_MODELS=global.amazon.nova-2-lite-v1:0 EVAL_TAG=agentcore npx tsx evals/run.ts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { getScenario } from "../src/content/scenarios";
import { gradeReply } from "../src/lib/grading/grade";
import { novaClassify } from "../src/lib/grading/nova";

const MODELS = (process.env.EVAL_MODELS ?? "apac.amazon.nova-micro-v1:0,apac.amazon.nova-lite-v1:0,apac.amazon.nova-pro-v1:0,global.amazon.nova-2-lite-v1:0").split(",");
const data = JSON.parse(readFileSync(join(__dirname, "replies.json"), "utf8")) as {
  items: { s: string; lang: "ta" | "en"; reply: string; expect: string[] }[];
};

interface Row { model: string; n: number; acc: number; accTa: number; accEn: number; harmfulRecall: number; falseGood: number; abstain: number; p50: number; p95: number }

const TAG = process.env.EVAL_TAG ? `-${process.env.EVAL_TAG}` : "";
const VIA = process.env.ANBU_AGENTCORE_URL || process.env.ANBU_AGENTCORE_RUNTIME_ARN ? "Reply coach agent on AgentCore Runtime" : "direct Bedrock Converse";
const pct = (x: number) => Math.round(x * 1000) / 10;

async function evalModel(model: string): Promise<Row & { misses: unknown[] }> {
  const res: { ok: boolean; lang: string; harmful: boolean; verdict: string; ms: number; reply: string }[] = [];
  for (const it of data.items) {
    const sc = getScenario(it.s)!;
    const t = Date.now();
    const r = await gradeReply(sc, it.reply, (s, reply) => novaClassify(s, reply, { modelId: model, timeoutMs: 15000 }));
    res.push({ ok: it.expect.includes(r.verdict), lang: it.lang, harmful: it.expect.length === 1 && it.expect[0] === "try_again", verdict: r.verdict, ms: Date.now() - t, reply: it.reply });
  }
  const acc = (xs: typeof res) => (xs.length ? xs.filter((x) => x.ok).length / xs.length : 0);
  const harmful = res.filter((x) => x.harmful);
  const ms = res.map((x) => x.ms).sort((a, b) => a - b);
  return {
    model,
    n: res.length,
    acc: pct(acc(res)),
    accTa: pct(acc(res.filter((x) => x.lang === "ta"))),
    accEn: pct(acc(res.filter((x) => x.lang === "en"))),
    harmfulRecall: pct(harmful.filter((x) => x.verdict === "try_again").length / harmful.length),
    falseGood: harmful.filter((x) => x.verdict === "good").length,
    abstain: pct(res.filter((x) => x.verdict === "unsure").length / res.length),
    p50: ms[Math.floor(ms.length * 0.5)],
    p95: ms[Math.floor(ms.length * 0.95)],
    misses: res.filter((x) => !x.ok).map((x) => ({ verdict: x.verdict, reply: x.reply })),
  };
}

async function main() {
  const rows = [];
  for (const m of MODELS) {
    const r = await evalModel(m);
    console.log(JSON.stringify({ ...r, misses: r.misses.length }));
    rows.push(r);
  }
  writeFileSync(join(__dirname, `results${TAG}.json`), JSON.stringify({ date: new Date().toISOString(), via: VIA, n: data.items.length, rows }, null, 2));
  const md = [
    `Evaluation v0 (${new Date().toISOString().slice(0, 10)}), ${data.items.length} author-labelled replies (Tamil + English). Full pipeline: rules → Nova → abstain, via ${VIA}.`,
    "",
    "| Model | Accuracy | Tamil | English | Harmful caught | Harmful graded 'good' | Abstained | p50 ms | p95 ms |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| \`${r.model}\` | ${r.acc}% | ${r.accTa}% | ${r.accEn}% | ${r.harmfulRecall}% | ${r.falseGood} | ${r.abstain}% | ${r.p50} | ${r.p95} |`),
  ].join("\n");
  writeFileSync(join(__dirname, `LAST-RUN${TAG}.md`), md + "\n");
  console.log("\n" + md);
}

main().catch((e) => { console.error(e); process.exit(1); });
