import sample from "@/content/sample-day.json";
import type { BeeConversation } from "@/lib/bee/moments";

// "Try a sample day": a made-up, two-voice day (no real person, no real Bee) that is run through the same
// consent check, models and save step as a real Bee day. Its times are re-based to today in India time, so
// the sample always looks like a day that just happened; pressing the button twice on the same day lands on
// the same times, so nothing is saved twice.

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 330 * 60_000;
const istDayStart = (ms: number) => Math.floor((ms + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS;

type Raw = { start_time: number; end_time: number | null; transcriptions: { utterances: { spoken_at: number; created_at?: number }[] }[] };

export function sampleRead(now: number = Date.now()): { list: BeeConversation[]; wearer: string; waiting: number } {
  const convs = (sample as { conversations: Raw[] }).conversations;
  const shift = istDayStart(now) - istDayStart(Math.min(...convs.map((c) => c.start_time)));
  const moved = JSON.parse(JSON.stringify(sample.conversations)) as Raw[];
  for (const c of moved) {
    c.start_time += shift;
    if (c.end_time) c.end_time += shift;
    for (const t of c.transcriptions) for (const u of t.utterances) { u.spoken_at += shift; if (u.created_at) u.created_at += shift; }
  }
  return { list: moved as unknown as BeeConversation[], wearer: (sample as { wearer_name: string }).wearer_name, waiting: 0 };
}
