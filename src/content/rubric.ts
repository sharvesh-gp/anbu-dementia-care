// Rubric codes shared by the rule layer, the Nova grader and scenario content.
// Good codes are techniques we want to see; harmful codes always mean "try again".

export const GOOD_CODES = [
  "VALIDATE", // acknowledges the feeling behind the words
  "NO_ARGUE", // does not contradict or correct the person's reality
  "REDIRECT", // gently moves to a comforting topic or activity
  "SIMPLE", // short sentences, one idea at a time
  "REASSURE_SAFE", // reassures safety and presence
  "OFFER_CHOICE", // offers a small choice instead of an order
  "SELF_CARE", // caregiver pauses, breathes, steps away safely
] as const;

export const HARMFUL_CODES = [
  "ARGUE", // contradicts, insists on facts
  "QUIZ_MEMORY", // "don't you remember?", tests memory
  "HARSH_TRUTH", // blunt, distressing news delivered as a correction
  "BLAME", // blames or accuses the person
  "SCOLD", // raised voice, anger, shaming
  "THREAT", // threatens (hospital, leaving them, withholding)
  "RESTRAIN", // physically restrains or locks in without safety reason
] as const;

export type GoodCode = (typeof GOOD_CODES)[number];
export type HarmfulCode = (typeof HARMFUL_CODES)[number];
export type Code = GoodCode | HarmfulCode;
export const ALL_CODES: readonly Code[] = [...GOOD_CODES, ...HARMFUL_CODES];

export const isHarmful = (c: string): c is HarmfulCode => (HARMFUL_CODES as readonly string[]).includes(c);
export const isGood = (c: string): c is GoodCode => (GOOD_CODES as readonly string[]).includes(c);

export type Lang = "ta" | "en";
export type Text = Record<Lang, string>;

export const CODE_LABEL: Record<Code, Text> = {
  VALIDATE: { ta: "உணர்வை ஏற்றுக்கொள்ளுதல்", en: "Acknowledge the feeling" },
  NO_ARGUE: { ta: "வாதிடாமல் இருத்தல்", en: "Don't argue" },
  REDIRECT: { ta: "மெதுவாக கவனத்தை மாற்றுதல்", en: "Gently redirect" },
  SIMPLE: { ta: "சுருக்கமாக, எளிதாக பேசுதல்", en: "Keep it short and simple" },
  REASSURE_SAFE: { ta: "பாதுகாப்பு உணர்வு தருதல்", en: "Reassure they are safe" },
  OFFER_CHOICE: { ta: "சிறிய தேர்வு தருதல்", en: "Offer a small choice" },
  SELF_CARE: { ta: "உங்களை நீங்களே கவனித்தல்", en: "Look after yourself" },
  ARGUE: { ta: "வாதிடுதல்", en: "Arguing" },
  QUIZ_MEMORY: { ta: "ஞாபகத்தைச் சோதித்தல்", en: "Testing their memory" },
  HARSH_TRUTH: { ta: "கடுமையான உண்மையைச் சொல்லுதல்", en: "Blunt hard truth" },
  BLAME: { ta: "குற்றம் சாட்டுதல்", en: "Blaming" },
  SCOLD: { ta: "திட்டுதல் / கோபம்", en: "Scolding or anger" },
  THREAT: { ta: "மிரட்டுதல்", en: "Threatening" },
  RESTRAIN: { ta: "கட்டாயப்படுத்துதல்", en: "Forcing or restraining" },
};
