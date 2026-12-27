"use client";
import { EventStreamCodec } from "@smithy/eventstream-codec";
import { fromUtf8, toUtf8 } from "@smithy/util-utf8";
import { api } from "./backend";
import type { Lang } from "@/content/rubric";

// Streams microphone audio to Amazon Transcribe over a presigned WebSocket URL from our server.
// Audio goes straight from the browser to Transcribe and is never stored.

const codec = new EventStreamCodec(toUtf8, fromUtf8);

function encodeAudio(pcm: Int16Array): Uint8Array {
  return codec.encode({
    headers: {
      ":message-type": { type: "string", value: "event" },
      ":event-type": { type: "string", value: "AudioEvent" },
      ":content-type": { type: "string", value: "application/octet-stream" },
    },
    body: new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength),
  });
}

function downsample(input: Float32Array, fromRate: number, toRate: number): Int16Array {
  const ratio = fromRate / toRate;
  const out = new Int16Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    const v = Math.max(-1, Math.min(1, sum / Math.max(1, end - start)));
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return out;
}

export type TranscribeError = "mic_denied" | "daily_limit" | "sign_in_required" | "connect_failed";

export interface Recorder {
  stop: () => Promise<string>;
}

export async function startRecording(
  lang: Lang,
  onText: (text: string) => void,
  onError: (e: TranscribeError) => void,
): Promise<Recorder | null> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } });
  } catch {
    onError("mic_denied");
    return null;
  }

  const res = await api<{ url?: string; sampleRate?: number; error?: string }>(`/api/transcribe-url?lang=${lang}`);
  if (!res.ok || !res.data.url) {
    stream.getTracks().forEach((t) => t.stop());
    onError(res.status === 429 ? "daily_limit" : res.status === 401 ? "sign_in_required" : "connect_failed");
    return null;
  }

  const sampleRate = res.data.sampleRate ?? 16000;
  const ws = new WebSocket(res.data.url);
  ws.binaryType = "arraybuffer";
  const ctx = new AudioContext();
  const source = ctx.createMediaStreamSource(stream);
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  let finalText = "";
  let partial = "";
  let closedResolve: () => void = () => {};
  const closed = new Promise<void>((r) => (closedResolve = r));

  ws.onmessage = (ev) => {
    const msg = codec.decode(new Uint8Array(ev.data as ArrayBuffer));
    const type = msg.headers[":message-type"]?.value;
    const body = JSON.parse(toUtf8(msg.body) || "{}");
    if (type !== "event") {
      onError("connect_failed");
      return;
    }
    for (const r of body?.Transcript?.Results ?? []) {
      const text: string = r.Alternatives?.[0]?.Transcript ?? "";
      if (r.IsPartial) partial = text;
      else {
        finalText = `${finalText} ${text}`.trim();
        partial = "";
      }
    }
    onText(`${finalText} ${partial}`.trim());
  };
  ws.onerror = () => onError("connect_failed");
  ws.onclose = () => closedResolve();

  ws.onopen = () => {
    proc.onaudioprocess = (e) => {
      if (ws.readyState !== WebSocket.OPEN) return;
      ws.send(encodeAudio(downsample(e.inputBuffer.getChannelData(0), ctx.sampleRate, sampleRate)));
    };
    source.connect(proc);
    proc.connect(ctx.destination);
  };

  return {
    async stop() {
      proc.disconnect();
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
      if (ws.readyState === WebSocket.OPEN) ws.send(encodeAudio(new Int16Array(0))); // end of stream
      await Promise.race([closed, new Promise((r) => setTimeout(r, 2500))]);
      if (ws.readyState === WebSocket.OPEN) ws.close();
      await ctx.close();
      return `${finalText} ${partial}`.trim();
    },
  };
}
