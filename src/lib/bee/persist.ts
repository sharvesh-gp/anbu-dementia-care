// Saving what a pass found: the two-line moments, the short notes and the family day update. Shared by
// the local connector and the app's "sample day" route, so both write exactly the same rows under the
// caller's own row-level security. Nothing here sees a transcript: only the results of a pass.
import { dayUpdate } from "@/lib/memory/extract";

export type MomentRow = Record<string, unknown>;
export type NoteRow = { bee_conversation_id: number; happened_at: string; kind: string; text_ta: string; text_en: string };

// The slice of the backend client this needs (the real client satisfies it; kept loose on purpose).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = { from: (table: string) => any };

export async function persistPass(anbu: Db, found: MomentRow[], notes: NoteRow[]) {
  let saved = 0;
  for (const row of found) {
    const r = await anbu.from("bee_moments").upsert(row, { onConflict: "owner_id,bee_conversation_id,happened_at,person_line", ignoreDuplicates: true }).select("id");
    if (!r.error) saved += (r.data as unknown[] | null)?.length ?? 0; // rows actually inserted, not ignored duplicates
  }

  // Memory notes and the family update go to the care circle (owner creates one in the app).
  const circle = await anbu.from("circles").select("id, share_day_updates").limit(1).maybeSingle();
  let notesSaved = 0;
  let updated = false;
  if (circle.data) {
    // Notes are made once per conversation: re-runs never add reworded duplicates.
    const ids = [...new Set(notes.map((n) => n.bee_conversation_id))];
    const already = new Set(
      (((await anbu.from("memories").select("bee_conversation_id").eq("circle_id", circle.data.id).in("bee_conversation_id", ids)).data ?? []) as { bee_conversation_id: number }[]).map((r) => r.bee_conversation_id),
    );
    for (const n of notes.filter((x) => !already.has(x.bee_conversation_id))) {
      const r = await anbu.from("memories").upsert({ circle_id: circle.data.id, ...n }, { onConflict: "circle_id,happened_at,text_en", ignoreDuplicates: true }).select("id");
      if (!r.error) notesSaved += (r.data as unknown[] | null)?.length ?? 0;
    }
    if (circle.data.share_day_updates) {
      const days = new Map<string, typeof notes>();
      for (const n of notes) {
        const day = new Date(n.happened_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
        days.set(day, [...(days.get(day) ?? []), n]);
      }
      for (const [day] of days) {
        const start = new Date(`${day}T00:00:00+05:30`).toISOString();
        const end = new Date(new Date(start).getTime() + 86_400_000).toISOString();
        const all = (await anbu.from("memories").select("kind, text_en, text_ta, happened_at").eq("circle_id", circle.data.id).gte("happened_at", start).lt("happened_at", end).order("happened_at")).data ?? [];
        const u = dayUpdate(all);
        if (u) {
          const existing = await anbu.from("day_updates").select("id").eq("circle_id", circle.data.id).eq("day", day).maybeSingle();
          const r = existing.data
            ? await anbu.from("day_updates").update(u).eq("id", existing.data.id)
            : await anbu.from("day_updates").insert({ circle_id: circle.data.id, day, ...u });
          updated = updated || !r.error;
        }
      }
    }
  }
  return { saved, notesSaved, updated, circle: !!circle.data };
}
