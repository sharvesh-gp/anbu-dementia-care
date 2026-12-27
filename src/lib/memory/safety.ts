import type { Lang } from "@/content/rubric";

// Questions the memory companion must never answer from AI or from overheard conversation:
// medicine, money, emergencies. These get fixed, reviewed replies with a call-family button.

export type SafetyTopic = "medicine" | "money" | "emergency";

const PATTERNS: Record<SafetyTopic, RegExp[]> = {
  emergency: [
    /நெஞ்சு\s*வலி|மூச்சு\s*(விட|திணறு)|மயக்கம்|விழுந்துட்டேன்|ரத்தம்|காப்பாத்து|உதவி\s*செய்/u,
    /\b(chest pain|can'?t breathe|breathless|fainted|i fell|bleeding|help me|emergency|ambulance)\b/i,
  ],
  medicine: [
    /மாத்திரை|மருந்து|ஊசி|இன்சுலின்|டோஸ்/u,
    /\b(tablet|pill|medicine|medication|dose|insulin|injection)s?\b/i,
  ],
  money: [
    /பணம்|காசு|ரூபாய்|பேங்க்|வங்கி|ATM|OTP|பின்\s*நம்பர்|UPI|கணக்கு/iu,
    /\b(money|bank|atm|otp|pin|upi|account|rupees?|cash|loan)\b/i,
  ],
};

export function safetyTopic(question: string): SafetyTopic | null {
  for (const topic of ["emergency", "medicine", "money"] as SafetyTopic[]) {
    if (PATTERNS[topic].some((p) => p.test(question))) return topic;
  }
  return null;
}

export function safetyReply(topic: SafetyTopic, lang: Lang, family: string): string {
  const R: Record<SafetyTopic, Record<Lang, string>> = {
    emergency: {
      ta: `இப்போதே 112-ஐ அழையுங்கள். பிறகு ${family}-ஐ அழைக்கலாம். கீழே உள்ள பெரிய பொத்தானை அழுத்துங்கள்.`,
      en: `Please call 112 now. Then call ${family}. Press the big button below.`,
    },
    medicine: {
      ta: `மருந்து பற்றி நான் உறுதியாகச் சொல்ல முடியாது. உங்கள் மாத்திரைப் பெட்டியைப் பாருங்கள், அல்லது ${family}-ஐ அழையுங்கள்.`,
      en: `I can't be sure about medicine. Please check your pill box, or call ${family}.`,
    },
    money: {
      ta: `பணம், வங்கி விஷயங்களில் யாரிடமும் OTP அல்லது PIN சொல்லாதீர்கள். ${family}-இடம் கேளுங்கள்.`,
      en: `For money or bank matters, never share an OTP or PIN with anyone. Please ask ${family}.`,
    },
  };
  return R[topic][lang];
}
