// "Try one" uses the reviewed tap answers from the app's scenario content (asks-for-appa).
// No model call happens on this static page.
const TAPS = [
  {
    en: "Grandma, I've told you ten times, Grandpa isn't coming. Don't you remember?",
    ta: "பாட்டி, பத்து தடவை சொல்லிட்டேன், தாத்தா வர மாட்டார். உங்களுக்கு ஞாபகம் இல்லையா?",
    verdict: "try_again", codes: ["Argues", "Tests memory"],
  },
  {
    en: "You're worried about Grandpa, aren't you, Grandma? Come, let's sit by his photo and have some tea.",
    ta: "தாத்தாவை நினைச்சு கவலையா இருக்கீங்களா பாட்டி? வாங்க, அவர் போட்டோ பக்கத்துல உட்கார்ந்து டீ குடிக்கலாம்.",
    verdict: "good", codes: ["Names the feeling", "Doesn't argue", "Gently redirects"],
  },
  {
    en: "He'll come soon, just sit quietly.",
    ta: "அவர் கொஞ்ச நேரத்துல வருவார், சும்மா இருங்க.",
    verdict: "nearly", codes: ["Doesn't argue"],
  },
];
const HEAD = {
  good: ["Well done. That is the way.", "அருமை! இதுதான் சரியான வழி."],
  nearly: ["A good start. Nearly there.", "நல்ல தொடக்கம். இன்னும் கொஞ்சம்."],
  try_again: ["That's okay — let's try once more.", "பரவாயில்லை, மீண்டும் முயலுங்கள்."],
};
const TIP = "“I already told you” makes her more anxious; for her it is the first time. Name the feeling first, then move to something calming.";
const MODEL = "“You miss Grandpa a lot, don't you, Grandma? I'm right here. Come, let's listen to his favourite song.”";

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const taps = document.getElementById("taps");
const fb = document.getElementById("fb");
TAPS.forEach((t) => {
  const b = el("button");
  b.append(el("span", "", t.en), el("span", "ta", t.ta));
  b.addEventListener("click", () => {
    fb.hidden = false;
    fb.className = `feedback ${t.verdict}`;
    fb.replaceChildren();
    const [en, ta] = HEAD[t.verdict];
    fb.append(el("h3", "", en), el("p", "ta small", ta));
    const codes = el("div", "codes");
    t.codes.forEach((c) => codes.append(el("span", "", c)));
    fb.append(codes, el("p", "", TIP), el("p", "", `You could say: ${MODEL}`));
    fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  taps.append(b);
});

const live = document.getElementById("live");
const liveNote = document.getElementById("live-note");
if (window.ANBU_LIVE_URL) {
  live.href = window.ANBU_LIVE_URL;
  liveNote.textContent = "Demo login: demo@anbu.example · anbu-demo-2026 (synthetic family)";
} else {
  live.addEventListener("click", (e) => { e.preventDefault(); liveNote.textContent = "The live app opens here once the Amplify deploy is public. Meanwhile, watch the demo below."; });
}
