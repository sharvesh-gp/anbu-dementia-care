// Signs in to the local app as the synthetic demo account (headless Edge, DevTools protocol) and
// saves phone-sized screenshots for the story video into video/shots/.
//   DEMO_EMAIL=... DEMO_PASSWORD=... node video/capture.mjs [recon]
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const email = process.env.DEMO_EMAIL, password = process.env.DEMO_PASSWORD, recon = process.argv[2] === "recon", askOnly = process.argv[2] === "ask";
const APP = process.env.APP_URL ?? "http://localhost:3000", W = 430, H = 932, SCALE = 2;
const out = resolve("video/shots"); mkdirSync(out, { recursive: true });
const edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", port = 9444;
const proc = spawn(edge, [`--remote-debugging-port=${port}`, "--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${mkdtempSync(join(tmpdir(), "edge-"))}`, `--window-size=${W},${H}`, "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
async function connect() {
  for (let i = 0; i < 40; i++) {
    try { const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); break; } } catch { /* not up yet */ }
    await sleep(500);
  }
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
const viewport = (h) => send("Emulation.setDeviceMetricsOverride", { width: W, height: h, deviceScaleFactor: SCALE, mobile: true });
const go = async (path, wait = 3500) => { await send("Page.navigate", { url: APP + path }); await sleep(wait); };
const shot = async (name, full = false) => {
  await ev("document.querySelectorAll('nextjs-portal').forEach((e) => e.remove())"); // hide the Next.js dev badge
  if (full) { const h = await ev("document.documentElement.scrollHeight"); await viewport(Math.min(h, 6000)); await sleep(700); } else await viewport(H);
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(out, `${name}.png`), Buffer.from(r.result.data, "base64")); await viewport(H); console.log("saved", name);
};
const clickText = (txt, nth = 0) => ev(`(() => { const bs = [...document.querySelectorAll('button,a')].filter(b => b.innerText.trim().startsWith(${JSON.stringify(txt)})); const b = bs[${nth}]; if (b) { b.click(); return true } return false })()`);
const buttons = () => ev("[...document.querySelectorAll('button,a')].map(b => b.innerText.trim().replace(/\\s+/g,' ').slice(0,70)).filter(Boolean)");

try {
  await connect(); await send("Page.enable"); await viewport(H);
  await go("/", 4000);
  if (await ev("!!document.querySelector('input[type=password]')") || (await ev("document.body.innerText")).includes("Sign in")) {
    await clickText("English"); await sleep(1200); await clickText("Sign in"); await sleep(900);
    await ev(`(() => { const set = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); };
      set(document.querySelector('input[type=email]'), ${JSON.stringify(email)}); set(document.querySelector('input[type=password]'), ${JSON.stringify(password)}); })()`);
    const bs = await ev("[...document.querySelectorAll('button')].filter(b => b.innerText.trim() === 'Sign in').length");
    await clickText("Sign in", bs - 1); await sleep(6000);
  }
  await ev("localStorage.setItem('lang','en')");
  if (askOnly) {
    await go("/ask", 4000); await shot("ask-top");
    console.log("asked:", await clickText("Who is coming to see me?")); await sleep(1500);
    console.log("pressed Ask:", await clickText("Ask", 0)); await sleep(12000);
    console.log((await ev("document.body.innerText")).replace(/\n+/g, " | ").slice(0, 900)); await shot("ask-answer", true);
  } else if (recon) {
    for (const p of ["/today", "/practice", "/practice/asks-for-appa", "/bee", "/circle", "/ask"]) { await go(p); console.log("\n==", p, "\n", (await ev("document.body.innerText")).replace(/\n+/g, " | ").slice(0, 500)); console.log("buttons:", JSON.stringify(await buttons())); }
  } else {
    await go("/today"); await shot("today");
    await go("/practice"); await shot("practice-list");
    await go("/practice/asks-for-appa"); await shot("practice-1-situation");
    await shot("practice-1-full", true);
    const taps = await ev("[...document.querySelectorAll('button')].map(b => b.innerText.trim())");
    console.log("buttons on practice:", JSON.stringify(taps));
    const good = process.env.GOOD_TAP ?? "You're worried";
    console.log("tapped good:", await clickText(good)); await sleep(2500); await shot("practice-2-good", true);
    await go("/practice/asks-for-appa"); console.log("tapped bad:", await clickText(process.env.BAD_TAP ?? "Grandma, I've told")); await sleep(2500); await shot("practice-3-bad", true);
    await go("/bee", 6000); await shot("bee-top"); await shot("bee-full", true);
    await go("/circle", 5000); await shot("circle-top"); await shot("circle-full", true);
    await go("/ask", 4000); await shot("ask-top"); await clickText("Who is coming to see me?"); await sleep(1500); await clickText("Ask", 0); await sleep(12000); await shot("ask-answer", true);
    await go("/", 3000); await shot("home");
    await go("/practice/asks-for-appa", 4000); console.log("toggled to Tamil:", await clickText("தமிழ்")); await sleep(2500); await shot("practice-ta-top"); await shot("practice-ta-full", true);
    await go("/bee", 5000); await shot("bee-ta-top"); await clickText("English"); await sleep(1500);
  }
} finally { try { ws?.close(); } catch { /* ignore */ } proc.kill(); }
