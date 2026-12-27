import type { Text } from "./rubric";

// Before/after check. Situations differ from the practice scenarios so the "after" score is not
// just memory of practised answers. One option per item is the person-centred reply.

export interface KnowledgeItem {
  id: string;
  prompt: Text;
  options: { id: string; text: Text; correct: boolean }[];
}

export const KNOWLEDGE: KnowledgeItem[] = [
  {
    id: "k1",
    prompt: { ta: "பாட்டி: “இன்னிக்கு என் கல்யாணம், புடவை எங்கே?”", en: "Paati: “It's my wedding today, where is my saree?”" },
    options: [
      { id: "a", text: { ta: "உங்களுக்கு 80 வயசு, கல்யாணம் எப்பவோ ஆச்சு.", en: "You're 80, you got married long ago." }, correct: false },
      { id: "b", text: { ta: "எந்தப் புடவை பிடிக்கும்? உங்க கல்யாணம் பத்தி சொல்லுங்களேன்.", en: "Which saree do you like? Tell me about your wedding." }, correct: true },
      { id: "c", text: { ta: "அமைதியா உட்காருங்க.", en: "Sit quietly." }, correct: false },
    ],
  },
  {
    id: "k2",
    prompt: { ta: "தாத்தா கோபமாக: “யாரோ என் கண்ணாடியை ஒளிச்சு வெச்சிட்டாங்க!”", en: "Thatha, angry: “Someone has hidden my glasses!”" },
    options: [
      { id: "a", text: { ta: "யாரும் ஒளிக்கல, நீங்கதான் மறந்துட்டீங்க.", en: "Nobody hid them, you forgot." }, correct: false },
      { id: "b", text: { ta: "சரி, நான் யாரையும் தொட விடமாட்டேன்.", en: "Okay, I won't let anyone touch them." }, correct: false },
      { id: "c", text: { ta: "கண்ணாடி இல்லாம கஷ்டமா இருக்கும். வாங்க சேர்ந்து தேடலாம்.", en: "It's hard without your glasses. Let's look together." }, correct: true },
    ],
  },
  {
    id: "k3",
    prompt: { ta: "பாட்டி சாப்பிட மறுக்கிறார்: “எனக்குப் பசிக்கல.”", en: "Grandma refuses food: “I'm not hungry.”" },
    options: [
      { id: "a", text: { ta: "கொஞ்சம் கழிச்சு உங்களுக்குப் பிடிச்ச பொங்கல் சாப்பிடலாமா?", en: "Shall we have your favourite pongal a little later?" }, correct: true },
      { id: "b", text: { ta: "சாப்பிடலைன்னா மருந்து கொடுக்க முடியாது!", en: "If you don't eat, I can't give your medicine!" }, correct: false },
      { id: "c", text: { ta: "நீங்க காலையிலிருந்து எதுவுமே சாப்பிடல, ஞாபகம் இருக்கா?", en: "You haven't eaten since morning, remember?" }, correct: false },
    ],
  },
  {
    id: "k4",
    prompt: { ta: "தாத்தா கண்ணாடியில் தன்னைப் பார்த்து பயப்படுகிறார்: “யாரோ வீட்டுக்குள்ள இருக்காங்க!”", en: "Grandpa is scared of his reflection: “There's a stranger in the house!”" },
    options: [
      { id: "a", text: { ta: "அது நீங்கதான்பா, கண்ணாடியைப் பாருங்க!", en: "That's you, Grandpa, look at the mirror!" }, correct: false },
      { id: "b", text: { ta: "பயமா இருக்கா? நான் இருக்கேன். வாங்க, வேற அறைக்குப் போகலாம்.", en: "You're scared? I'm here. Come, let's go to the other room." }, correct: true },
      { id: "c", text: { ta: "அங்கே யாரும் இல்ல.", en: "There's nobody there." }, correct: false },
    ],
  },
  {
    id: "k5",
    prompt: { ta: "பாட்டி ஒரே பாட்டை மீண்டும் மீண்டும் பாடுகிறார். உங்களுக்கு எரிச்சல்.", en: "Grandma sings the same song again and again. You feel irritated." },
    options: [
      { id: "a", text: { ta: "“போதும் பாட்டி!” என்று சொல்வது.", en: "Say “Enough, Grandma!”" }, correct: false },
      { id: "b", text: { ta: "அவர் சந்தோஷமாக இருந்தால் தொடரட்டும்; எனக்குத் தேவைப்பட்டால் சற்று விலகி மூச்சு விடுவேன்.", en: "If she's happy, let her sing; if I need to, I'll step away and breathe." }, correct: true },
      { id: "c", text: { ta: "டிவி சத்தத்தை அதிகமாக்குவது.", en: "Turn the TV up loud." }, correct: false },
    ],
  },
  {
    id: "k6",
    prompt: { ta: "தாத்தா இரவு 11 மணிக்கு: “கடைக்குப் போகணும், பால் வாங்கணும்.”", en: "Thatha at 11 pm: “I need to go to the shop to buy milk.”" },
    options: [
      { id: "a", text: { ta: "இப்போ கடை மூடியிருக்கும். பால் ஃபிரிட்ஜ்ல இருக்கு, வாங்க பார்க்கலாம்.", en: "The shop is closed now. There's milk in the fridge, come let's check." }, correct: true },
      { id: "b", text: { ta: "உங்களால தனியா போக முடியாது.", en: "You can't go out alone." }, correct: false },
      { id: "c", text: { ta: "கதவைப் பூட்டிவிட்டு ஒன்றும் சொல்லாமல் இருப்பது.", en: "Lock the door and say nothing." }, correct: false },
    ],
  },
];

export const CONFIDENCE: Text[] = [
  { ta: "கோபமான அல்லது குழப்பமான தருணத்தில் அமைதியாகப் பதில் சொல்ல", en: "Answering calmly in an angry or confused moment" },
  { ta: "வாதிடாமல் கவனத்தை மாற்ற", en: "Redirecting without arguing" },
  { ta: "மறுப்பு (குளியல், மருந்து) வரும்போது சமாளிக்க", en: "Handling refusals (bathing, medicine)" },
  { ta: "எனக்கே கோபம் வரும்போது என்னைக் கட்டுப்படுத்த", en: "Managing my own anger or frustration" },
  { ta: "தேவைப்படும்போது உதவி கேட்க", en: "Asking for help when I need it" },
];

// WHO-5 Well-Being Index (free to use; WHO Collaborating Centre in Mental Health, Psychiatric Centre
// North Zealand). Answers 0–5, raw score 0–25; raw ≤ 12 suggests poor wellbeing.
export const WHO5: Text[] = [
  { ta: "நான் மகிழ்ச்சியாகவும் நல்ல மனநிலையிலும் இருந்தேன்", en: "I have felt cheerful and in good spirits" },
  { ta: "நான் அமைதியாகவும் நிம்மதியாகவும் இருந்தேன்", en: "I have felt calm and relaxed" },
  { ta: "நான் சுறுசுறுப்பாகவும் உற்சாகமாகவும் இருந்தேன்", en: "I have felt active and vigorous" },
  { ta: "நான் புத்துணர்வுடனும் ஓய்வுடனும் எழுந்தேன்", en: "I woke up feeling fresh and rested" },
  { ta: "என் அன்றாட வாழ்க்கை எனக்கு ஆர்வமூட்டும் விஷயங்களால் நிறைந்திருந்தது", en: "My daily life has been filled with things that interest me" },
];

export const WHO5_SCALE: Text[] = [
  { ta: "ஒருபோதும் இல்லை", en: "At no time" },
  { ta: "சில நேரம்", en: "Some of the time" },
  { ta: "பாதி நேரத்திற்குக் குறைவாக", en: "Less than half the time" },
  { ta: "பாதி நேரத்திற்கு மேல்", en: "More than half the time" },
  { ta: "பெரும்பாலான நேரம்", en: "Most of the time" },
  { ta: "எப்போதும்", en: "All of the time" },
];
export const WHO5_LOW = 12;
