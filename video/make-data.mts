// Bundles timeline.json and the app's own Tamil/English strings into video/data.js for the renderer.
import { readFileSync, writeFileSync } from "node:fs";
import { SCENARIOS } from "../src/content/scenarios";
import { STRINGS } from "../src/lib/i18n";

const timeline = JSON.parse(readFileSync("video/timeline.json", "utf8"));
const s = SCENARIOS.find((x) => x.slug === "asks-for-appa")!;
const str = (k: string) => (STRINGS as Record<string, { ta: string; en: string }>)[k];
const data = {
  timeline,
  ta: {
    // Tamil comes from the app's own scenario text, keyed by the spoken line it matches.
    "02": s.personLine.ta, "03": s.taps[0].text.ta, "06": s.taps[1].text.ta,
    title: s.title.ta, situation: s.situation.ta,
  },
  en: { title: s.title.en, situation: s.situation.en, personLine: s.personLine.en, tapA: s.taps[0].text.en, tapB: s.taps[1].text.en },
  codes: { bad: s.taps[0].codes, good: s.taps[1].codes },
  disclaimer: { ta: str("notMedical")?.ta, en: str("notMedical")?.en },
};
writeFileSync("video/data.js", `window.DATA = ${JSON.stringify(data, null, 1)};\n`);
console.log("data.js written;", Object.keys(data.ta).length, "Tamil strings");
