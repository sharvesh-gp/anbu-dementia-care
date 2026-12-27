#!/usr/bin/env python3
"""Builds the Anbu demo video (1920x1080, under 3 minutes) from rendered slides, real-app
keyframes and an Amazon Polly (Kajal, en-IN) voice-over, with burned-in English captions.

Steps: Polly speech marks -> timeline -> caption PNGs (Playwright) -> ffmpeg.
Run from hackathon/anbu/video with the local servers up (see README in this folder).
"""
import json
import os
import subprocess
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
FPS = 30
XF = 0.35  # crossfade between frames inside a segment
LEAD = 0.4  # silence before the voice in each segment
MIN_PER_FRAME = 2.6


def run(*cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, text=True, **kw)


def dur(path):
    return float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path).stdout)


script = json.load(open("script.json"))
os.makedirs("marks", exist_ok=True)
os.makedirs("captions", exist_ok=True)
os.makedirs("segs", exist_ok=True)
env = {**os.environ, "PAGER": "cat"}

timeline, captions, t = [], [], 0.0
for s in script:
    mp3 = f"vo/{s['id']}.mp3"
    marks_path = f"marks/{s['id']}.json"
    if not os.path.exists(marks_path):
        run("aws", "polly", "synthesize-speech", "--engine", "neural", "--voice-id", "Kajal", "--language-code", "en-IN",
            "--output-format", "json", "--speech-mark-types", "sentence", "--text", s["vo"], marks_path,
            "--region", "ap-south-1", env=env)
    marks = [json.loads(line) for line in open(marks_path) if line.strip()]
    vo = dur(mp3)
    d = max(vo + LEAD + 0.7, len(s["frames"]) * MIN_PER_FRAME)
    timeline.append({**s, "start": t, "dur": d, "vo_seconds": vo})
    for i, m in enumerate(marks):
        a = t + LEAD + m["time"] / 1000
        b = t + LEAD + (marks[i + 1]["time"] / 1000 if i + 1 < len(marks) else vo) - 0.05
        captions.append({"start": round(a, 2), "end": round(b, 2), "text": m["value"]})
    t += d

total = t
print(f"total {total:.1f}s, {len(captions)} captions")
assert total < 180, "must stay under 3 minutes"

# SRT for the upload page
def ts(x):
    h, r = divmod(x, 3600); m, s = divmod(r, 60)
    return f"{int(h):02}:{int(m):02}:{int(s):02},{int(round((s % 1) * 1000)):03}"
with open("anbu-demo.srt", "w") as f:
    for i, c in enumerate(captions, 1):
        f.write(f"{i}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n\n")
with open("../site/assets/anbu-demo.vtt", "w") as f:
    f.write("WEBVTT\n\n")
    for c in captions:
        f.write(f"{ts(c['start']).replace(',', '.')} --> {ts(c['end']).replace(',', '.')}\n{c['text']}\n\n")

# Caption PNGs via Playwright (transparent background)
items = [(f"captions/c{i:03}.png", c["text"]) for i, c in enumerate(captions)]
js = "async (page) => { await page.setViewportSize({ width: 1920, height: 200 }); const items = " + json.dumps(items) + """;
  for (const [file, text] of items) {
    await page.goto('about:blank');
    await page.goto('http://localhost:8766/video/caption.html#' + encodeURIComponent(text));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: '""" + HERE + """/' + file, omitBackground: true });
  }
  return items.length; }"""
open("render-captions.js", "w").write(js)
run("playwright-cli", "-s=slides", "run-code", "--filename=render-captions.js")

# Segment videos: frames with crossfades
for i, s in enumerate(timeline):
    n = len(s["frames"])
    per = (s["dur"] + XF * (n - 1)) / n
    args = ["ffmpeg", "-y", "-loglevel", "error"]
    for fr in s["frames"]:
        args += ["-loop", "1", "-framerate", str(FPS), "-t", f"{per:.3f}", "-i", f"slides/{fr}.png"]
    if n == 1:
        filt = "[0]format=yuv420p,fade=t=in:st=0:d=0.25,fade=t=out:st=%.2f:d=0.25[v]" % (s["dur"] - 0.25)
    else:
        chain, prev = [], "[0]"
        for k in range(1, n):
            off = per * k - XF * k
            out = f"[x{k}]"
            chain.append(f"{prev}[{k}]xfade=transition=fade:duration={XF}:offset={off:.3f}{out}")
            prev = out
        filt = ";".join(chain) + f";{prev}format=yuv420p,fade=t=in:st=0:d=0.25,fade=t=out:st={s['dur'] - 0.25:.2f}:d=0.25[v]"
    args += ["-filter_complex", filt, "-map", "[v]", "-t", f"{s['dur']:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "medium", "-crf", "18", f"segs/{i:02}.mp4"]
    run(*args)

with open("segs/list.txt", "w") as f:
    for i in range(len(timeline)):
        f.write(f"file '{i:02}.mp4'\n")
run("ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "segs/list.txt", "-c", "copy", "segs/video.mp4")

# Voice track: each segment's mp3 delayed to its start
args = ["ffmpeg", "-y", "-loglevel", "error"]
for s in timeline:
    args += ["-i", f"vo/{s['id']}.mp3"]
parts = [f"[{i}]adelay={int((s['start'] + LEAD) * 1000)}:all=1[a{i}]" for i, s in enumerate(timeline)]
mix = "".join(f"[a{i}]" for i in range(len(timeline)))
args += ["-filter_complex", ";".join(parts) + f";{mix}amix=inputs={len(timeline)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,apad,atrim=0:{total:.3f}[a]",
         "-map", "[a]", "-ar", "48000", "-c:a", "aac", "-b:a", "160k", "segs/voice.m4a"]
run(*args)

# Burn captions in batches (keeps the filter graph small), then mux audio
src = "segs/video.mp4"
B = 20
for bi in range(0, len(captions), B):
    batch = list(enumerate(captions))[bi:bi + B]
    args = ["ffmpeg", "-y", "-loglevel", "error", "-i", src]
    for i, _ in batch:
        args += ["-i", f"captions/c{i:03}.png"]
    prev, chain = "[0]", []
    for k, (i, c) in enumerate(batch, 1):
        out = f"[o{k}]"
        chain.append(f"{prev}[{k}]overlay=0:880:enable='between(t,{c['start']},{c['end']})'{out}")
        prev = out
    dst = f"segs/cap{bi // B}.mp4"
    args += ["-filter_complex", ";".join(chain), "-map", prev, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", dst]
    run(*args)
    src = dst

out = os.path.join(HERE, "..", "site", "assets", "anbu-demo.mp4")
run("ffmpeg", "-y", "-loglevel", "error", "-i", src, "-i", "segs/voice.m4a", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "copy",
    "-movflags", "+faststart", "-shortest", out)
json.dump(timeline, open("timeline.json", "w"), indent=1)
print("wrote", os.path.relpath(out), f"{dur(out):.1f}s")
