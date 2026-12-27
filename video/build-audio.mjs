// Synthesizes every line of script.json with Amazon Polly (audio + word timings), measures the real
// durations, and writes timeline.json: when each line starts and ends, and when each word is said.
// Run from the project root:  node video/build-audio.mjs        (needs `aws login`, and ffprobe in WSL)
import { PollyClient, SynthesizeSpeechCommand } from "@aws-sdk/client-polly";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const here = resolve("video");
const script = JSON.parse(readFileSync(`${here}/script.json`, "utf8"));
mkdirSync(`${here}/audio`, { recursive: true });
const polly = new PollyClient({ region: process.env.POLLY_REGION ?? "ap-south-1", credentials: fromNodeProviderChain() });
const force = process.argv.includes("--force");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function ssml(line, v) {
  const rate = line.rate ?? v.rate, pitch = v.engine === "neural" ? null : v.pitch; // neural voices reject pitch
  let text = esc(line.text)
    .replace(/\bO T P\b/g, '<say-as interpret-as="characters">OTP</say-as>')
    .replace(/\.\.\./g, '<break time="350ms"/>');
  const attrs = [rate && `rate="${rate}"`, pitch && `pitch="${pitch}"`].filter(Boolean).join(" ");
  return `<speak>${attrs ? `<prosody ${attrs}>${text}</prosody>` : text}</speak>`;
}
const bytes = async (stream) => Buffer.from(await stream.transformToByteArray());
const wsl = (p) => p.replace(/^([A-Za-z]):/, (_, d) => `/mnt/${d.toLowerCase()}`).replace(/\\/g, "/");
const duration = (file) => parseFloat(execFileSync("wsl", ["-d", "Ubuntu", "-u", "root", "--", "ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wsl(resolve(file))]).toString().trim());

let chars = 0, t = 0.8; // short lead-in before the first word
const out = [];
for (const line of script.lines) {
  const v = script.voices[line.v];
  const mp3 = `${here}/audio/${line.id}-${line.v}.mp3`, marksFile = `${here}/audio/${line.id}-${line.v}.marks.json`;
  if (force || !existsSync(mp3) || !existsSync(marksFile)) {
    const base = { Engine: v.engine, VoiceId: v.voice, LanguageCode: v.lang, TextType: "ssml", Text: ssml(line, v) };
    const audio = await polly.send(new SynthesizeSpeechCommand({ ...base, OutputFormat: "mp3" }));
    writeFileSync(mp3, await bytes(audio.AudioStream));
    const marks = await polly.send(new SynthesizeSpeechCommand({ ...base, OutputFormat: "json", SpeechMarkTypes: ["word"] }));
    writeFileSync(marksFile, (await bytes(marks.AudioStream)).toString("utf8"));
    chars += line.text.length * 2;
  }
  const dur = duration(mp3);
  const words = readFileSync(marksFile, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)).map((m) => ({ t: +(m.time / 1000).toFixed(3), w: m.value }));
  const prev = out[out.length - 1];
  if (prev && prev.scene !== line.scene) t += 0.35; // a little air between scenes
  out.push({ id: line.id, scene: line.scene, v: line.v, text: line.text, file: `audio/${line.id}-${line.v}.mp3`, start: +t.toFixed(3), end: +(t + dur).toFixed(3), words: words.map((w) => ({ t: +(t + w.t).toFixed(3), w: w.w })) });
  t += dur + (line.gap ?? 0.6) * 0.5; // pauses tightened: the hackathon needs the video under three minutes
}
const total = +(out[out.length - 1].end + 2.8).toFixed(2); // end card
writeFileSync(`${here}/timeline.json`, JSON.stringify({ total, lines: out }, null, 1));
console.log(JSON.stringify({ lines: out.length, pollyCharsBilledThisRun: chars, speechEnds: out[out.length - 1].end, total }));
for (const s of [...new Set(out.map((l) => l.scene))]) { const ls = out.filter((l) => l.scene === s); console.log(s.padEnd(9), ls[0].start.toFixed(1), "→", ls[ls.length - 1].end.toFixed(1)); }
