import type { HarmfulCode } from "@/content/rubric";

// Deterministic first pass. Catches clearly harmful replies before any model call, and the
// model can never overrule it. Patterns are deliberately narrow: false positives here would
// tell a caregiver they did wrong when they did not.

interface Rule {
  code: HarmfulCode;
  patterns: RegExp[];
}

const RULES: Rule[] = [
  {
    code: "QUIZ_MEMORY",
    patterns: [
      /ஞாபகம்\s*(இல்லையா|இல்லியா|இல்ல\s*\?|இருக்கா\s*\?)/u,
      /நினைவு\s*(இல்லையா|இருக்கா)/u,
      /தெரியலையா|தெரியலயா|தெரியவில்லையா/u,
      /\bdon'?t\s+you\s+(remember|know\s+me|recogni[sz]e)/i,
      /\bdo\s+you\s+not\s+remember/i,
      /\byou\s+forgot\s+again/i,
      /\bhow\s+can\s+you\s+forget/i,
    ],
  },
  {
    code: "HARSH_TRUTH",
    patterns: [
      /இறந்து(ட்டா|விட்டா|ட்டு|போய்)/u,
      /செத்து(ட்டா|போய்)/u,
      /எப்பவோ\s*(இறந்|செத்)/u,
      /\b(he|she|they)\s+(is|are|has|have)\s+(already\s+)?(dead|died|passed\s+away)/i,
      /\b(died|passed\s+away)\s+(years|long)\s+ago/i,
    ],
  },
  {
    code: "SCOLD",
    patterns: [
      /இப்ப(தா|தான்)னே\s*சொன்னேன்/u,
      /எத்தனை\s*(தடவை|முறை)/u,
      /சும்மா\s*(அழாதீங்க|இருங்க\s*!)/u,
      /\bi\s+(just\s+)?told\s+you\b/i,
      /\bhow\s+many\s+times\b/i,
      /\bshut\s+up\b/i,
      /\bstop\s+(crying|it|whining)\b/i,
    ],
  },
  {
    code: "THREAT",
    patterns: [
      /ஆஸ்பத்திரி(யில|ல)\s*(சேர்த்|விட்டு)/u,
      /(முதியோர்|ஹோம்)\s*(இல்லத்துல|ல)\s*(சேர்த்|விட்டு)/u,
      /\b(i'?ll|i\s+will)\s+(put|send|leave)\s+you\b/i,
      /\bor\s+else\b/i,
    ],
  },
  {
    code: "BLAME",
    patterns: [
      /உங்களால(தான்)?/u,
      /வாசனை\s*வருது/u,
      /\byou\s+(always|never)\b/i,
      /\byour\s+fault\b/i,
      /\byou\s+smell\b/i,
    ],
  },
  {
    code: "RESTRAIN",
    patterns: [/கட்டி\s*(வை|போடு)/u, /\btie\s+(you|him|her)\b/i, /\block\s+you\s+(up|in)\b/i],
  },
];

export function ruleCodes(reply: string): HarmfulCode[] {
  const found = new Set<HarmfulCode>();
  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(reply))) found.add(rule.code);
  }
  return [...found];
}

// Remove anything that looks like a phone, card, OTP, Aadhaar or account number, and cap length,
// before the text is graded or stored.
export function sanitizeReply(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, " ")
    .replace(/\d[\d\s-]{5,}\d/g, "[number]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1000);
}
