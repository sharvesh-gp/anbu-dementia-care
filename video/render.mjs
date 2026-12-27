// Renders scene.html frame by frame (headless Edge, DevTools protocol).
//   node video/render.mjs stills 5,30,50           -> video/stills/t-5.00.jpg ...
//   node video/render.mjs frames [from] [to] [fps] -> video/frames/f_00000.jpg ...
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [mode, a1, a2, a3] = process.argv.slice(2);
const here = resolve("video"), total = JSON.parse(readFileSync(`${here}/timeline.json`, "utf8")).total;
const edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", port = 9555;
const proc = spawn(edge, [`--remote-debugging-port=${port}`, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--disable-background-timer-throttling", "--disable-features=CalculateNativeWinOcclusion", "--force-device-scale-factor=1", `--user-data-dir=${mkdtempSync(join(tmpdir(), "edge-"))}`, "--window-size=1920,1080", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
for (let i = 0; i < 60 && !ws; i++) { try { const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); } } catch { await sleep(500); } }
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === "Runtime.exceptionThrown") console.error("PAGE ERROR:", JSON.stringify(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text).slice(0, 500)); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((r, j) => { const i = ++id; const to = setTimeout(() => { pending.delete(i); j(new Error("CDP timeout: " + method)); }, 20000); pending.set(i, (d) => { clearTimeout(to); r(d); }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(`${here}/scene.html`).href });
  await sleep(2500);
  await ev("document.fonts.ready.then(()=>true)");
  // preload every phone screenshot once so the first frame that uses it isn't blank
  await ev("(async()=>{for(const t of [0,20,70,80,100,120,140,150,160]){render(t);} await new Promise(r=>setTimeout(r,2500)); return true})()");
  const cap = async (t, file, q = 90) => { await ev(`render(${t})`); const r = await send("Page.captureScreenshot", { format: "jpeg", quality: q }); writeFileSync(file, Buffer.from(r.result.data, "base64")); };
  if (mode === "stills") {
    mkdirSync(`${here}/stills`, { recursive: true });
    for (const t of a1.split(",").map(Number)) { await cap(t, `${here}/stills/t-${t.toFixed(2)}.jpg`); console.log("still", t); }
  } else if (mode === "frames") {
    const from = Number(a1 ?? 0), to = Number(a2 ?? total), fps = Number(a3 ?? 30);
    mkdirSync(`${here}/frames`, { recursive: true });
    const n = Math.round((to - from) * fps); const t0 = Date.now();
    for (let i = 0; i < n; i++) { const f = `${here}/frames/f_${String(i).padStart(5, "0")}.jpg`; if (existsSync(f)) continue; await cap(from + i / fps, f, 88); if (i % 300 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
    console.log("done", n, "frames");
  }
} finally { try { ws.close(); } catch { /* ignore */ } proc.kill(); }
