// Mixes the Polly lines (placed at their timeline start times) with a very quiet generated pad, normalises
// loudness, writes captions (.srt), and - when frames exist - encodes the final mp4. ffmpeg runs inside WSL.
//   node video/assemble.mjs audio      -> video/mix.m4a + video/anbu-story.srt
//   node video/assemble.mjs video      -> video/anbu-story.mp4 (needs video/frames/)
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const mode = process.argv[2] ?? "audio";
const tl = JSON.parse(readFileSync("video/timeline.json", "utf8")), total = tl.total;
const wsl = (p) => p.replace(/^([A-Za-z]):/, (_, d) => `/mnt/${d.toLowerCase()}`).replaceAll("\\", "/");
const root = wsl(process.cwd()) + "/video";
const run = (cmd) => { const r = spawnSync("wsl", ["-d", "Ubuntu", "-u", "root", "--", "bash", "-lc", cmd], { encoding: "utf8", maxBuffer: 1 << 26 }); if (r.status !== 0) { console.error(r.stderr.slice(-1800)); process.exit(1); } return r.stdout + r.stderr; };

if (mode === "audio") {
  const gain = { N: 1.0, G: 1.15, D: 0.95, A: 1.0 };
  const ins = tl.lines.map((l) => `-i ${root}/${l.file.replace(/^.*[\\/]/, "audio/")}`).join(" ");
  const chains = tl.lines.map((l, i) => `[${i}:a]aresample=48000,volume=${gain[l.v] ?? 1},adelay=${Math.round(l.start * 1000)}|${Math.round(l.start * 1000)}[a${i}]`);
  const n = tl.lines.length;
  const pad = `aevalsrc='0.5*sin(2*PI*110*t)+0.35*sin(2*PI*164.81*t)+0.25*sin(2*PI*220*t)*(0.6+0.4*sin(2*PI*0.11*t))':s=48000:d=${total},lowpass=f=500,volume=0.018,afade=t=in:d=3,afade=t=out:st=${(total - 3).toFixed(2)}:d=3[pad]`;
  const mix = `${tl.lines.map((_, i) => `[a${i}]`).join("")}amix=inputs=${n}:normalize=0:dropout_transition=0[speech]`;
  const fc = [...chains, mix, pad, `[speech][pad]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,atrim=0:${total}[out]`].join(";");
  writeFileSync("video/filter.txt", fc);
  console.log(run(`cd ${root} && ffmpeg -y -loglevel error ${ins} -/filter_complex filter.txt -map "[out]" -c:a aac -b:a 160k -ar 48000 mix.m4a && ffprobe -v error -show_entries format=duration -of csv=p=0 mix.m4a`));
  const t2 = (s) => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`; };
  const who = { G: "Grandma: ", D: "Dev: ", A: "Anbu: " };
  const srt = tl.lines.map((l, i) => `${i + 1}\n${t2(l.start)} --> ${t2(l.end + 0.3)}\n${who[l.v] ?? ""}${l.text.replace("O T P", "OTP")}\n`).join("\n");
  writeFileSync("video/anbu-story.srt", srt);
  console.log("srt written");
} else {
  console.log(run(`cd ${root} && ffmpeg -y -loglevel error -framerate 25 -i frames/f_%05d.jpg -i mix.m4a -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -r 25 -c:a copy -movflags +faststart -shortest anbu-story.mp4 && ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height -of default=nw=1 anbu-story.mp4`));
}
