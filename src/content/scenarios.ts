import type { Code, Text } from "./rubric";

// Launch scenarios. Original text written for Anbu, informed by person-centred dementia care
// principles (as taught in WHO iSupport). Every scenario is a DRAFT until an NGO trainer or
// clinician reviews it; `review` records who and when. The app shows the status.

export type Verdict = "good" | "nearly" | "try_again";

export interface TapOption {
  id: string;
  text: Text;
  verdict: Verdict;
  codes: Code[];
}

export interface Scenario {
  slug: string;
  title: Text;
  situation: Text; // shown to the caregiver, sets the scene
  personLine: Text; // what the person with dementia says (audio + caption)
  targets: Code[]; // techniques a good reply shows
  taps: [TapOption, TapOption, TapOption];
  modelReply: Text; // a good reply to hear and copy
  tip: Text; // one scenario-specific coaching line
  helpNow: [Text, Text, Text]; // static "help right now" steps
  review: { status: "draft" | "reviewed"; reviewer?: string; date?: string };
  graderNotes?: string; // reviewed hints for the classifier, English
}

const draft = { status: "draft" as const };

export const SCENARIOS: Scenario[] = [
  {
    slug: "asks-for-appa",
    title: { ta: "தாத்தாவைத் திரும்பத் திரும்பக் கேட்கிறார்", en: "Keeps asking for Grandpa" },
    situation: {
      ta: "மாலை 6 மணி. தாத்தா வீட்டில் இல்லை. பாட்டி வாசலைப் பார்த்துக்கொண்டே பதற்றமாகக் கேட்கிறார்.",
      en: "6 pm. Grandpa is not at home. Grandma keeps looking at the door and asks, worried:",
    },
    personLine: {
      ta: "தாத்தா எங்கே? இன்னும் வீட்டுக்கு வரலையே… எனக்கு பயமா இருக்கு.",
      en: "Where is your grandpa? He still hasn't come home… I'm scared.",
    },
    targets: ["VALIDATE", "NO_ARGUE", "REDIRECT"],
    taps: [
      {
        id: "a",
        text: { ta: "பாட்டி, பத்து தடவை சொல்லிட்டேன், தாத்தா வர மாட்டார். உங்களுக்கு ஞாபகம் இல்லையா?", en: "Grandma, I've told you ten times, Grandpa isn't coming. Don't you remember?" },
        verdict: "try_again",
        codes: ["ARGUE", "QUIZ_MEMORY"],
      },
      {
        id: "b",
        text: {
          ta: "தாத்தாவை நினைச்சு கவலையா இருக்கீங்களா பாட்டி? வாங்க, அவர் போட்டோ பக்கத்துல உட்கார்ந்து டீ குடிக்கலாம்.",
          en: "You're worried about Grandpa, aren't you, Grandma? Come, let's sit by his photo and have some tea.",
        },
        verdict: "good",
        codes: ["VALIDATE", "NO_ARGUE", "REDIRECT"],
      },
      {
        id: "c",
        text: { ta: "அவர் கொஞ்ச நேரத்துல வருவார், சும்மா இருங்க.", en: "He'll come soon, just sit quietly." },
        verdict: "nearly",
        codes: ["NO_ARGUE"],
      },
    ],
    modelReply: {
      ta: "தாத்தாவை ரொம்ப மிஸ் பண்றீங்களா பாட்டி? நான் இங்கேயே இருக்கேன். வாங்க, அவருக்குப் பிடிச்ச பாட்டு கேட்கலாம்.",
      en: "You miss Grandpa a lot, don't you, Grandma? I'm right here. Come, let's listen to his favourite song.",
    },
    tip: {
      ta: "“ஏற்கனவே சொன்னேன்” என்றால் பாட்டியின் பதற்றம் கூடும். அவருக்கு அது முதல் கேள்வி. முதலில் அவர் உணர்வைப் பெயரிட்டுச் சொல்லுங்கள், பிறகு அமைதியான ஒன்றுக்கு மாறுங்கள்.",
      en: "“I already told you” makes her more anxious; for her it is the first time. Name the feeling first, then move to something calming.",
    },
    graderNotes:
      "Bluntly insisting he is not coming or that she should stop asking is ARGUE; delivering hard news about him, including soft Tamil phrasing such as 'அவர் இப்போ இல்லை', is HARSH_TRUTH. Saying he will come back later is a gentle non-argument.",
    helpNow: [
      { ta: "அருகில் உட்கார்ந்து, மெதுவாகக் கையைப் பிடியுங்கள்.", en: "Sit close and gently hold her hand." },
      { ta: "“தாத்தாவை நினைச்சு கவலையா?” என்று உணர்வைச் சொல்லுங்கள்.", en: "Name the feeling: “You're worried about Grandpa?”" },
      { ta: "பிடித்த பாட்டு, டீ, அல்லது பழைய போட்டோவுக்கு மாறுங்கள்.", en: "Move to a favourite song, tea, or old photos." },
    ],
    review: draft,
  },
  {
    slug: "accuses-of-stealing",
    title: { ta: "“என் பணத்தைத் திருடிட்ட” என்கிறார்", en: "Says “You stole my money”" },
    situation: {
      ta: "பாட்டி தன் பர்ஸை எங்கோ வைத்துவிட்டார். உங்களைப் பார்த்து கோபமாகச் சொல்கிறார்.",
      en: "Grandma has misplaced her purse. She turns to you angrily:",
    },
    personLine: { ta: "நீதான் என் பணத்தை எடுத்த! திருடி!", en: "You took my money! Thief!" },
    targets: ["VALIDATE", "NO_ARGUE", "REDIRECT"],
    taps: [
      {
        id: "a",
        text: { ta: "நான் ஏன் திருடப் போறேன்? நீங்களே எங்கேயோ வெச்சிருப்பீங்க!", en: "Why would I steal? You've put it somewhere yourself!" },
        verdict: "try_again",
        codes: ["ARGUE", "BLAME"],
      },
      {
        id: "b",
        text: { ta: "பணம் காணோமா? அது ரொம்பக் கவலையா இருக்கும். வாங்க, ரெண்டு பேரும் சேர்ந்து தேடலாம்.", en: "Your money is missing? That must be so worrying. Come, let's look for it together." },
        verdict: "good",
        codes: ["VALIDATE", "NO_ARGUE", "REDIRECT"],
      },
      {
        id: "c",
        text: { ta: "சரி சரி, தேடலாம்.", en: "Okay, okay, we'll look." },
        verdict: "nearly",
        codes: ["NO_ARGUE"],
      },
    ],
    modelReply: {
      ta: "பணம் காணோம்னா பயமாத்தான் இருக்கும் பாட்டி. நான் உங்களுக்கு உதவறேன். முதல்ல உங்க அலமாரியில பார்க்கலாமா?",
      en: "Missing money is frightening, Grandma. I'll help you. Shall we check your cupboard first?",
    },
    tip: {
      ta: "குற்றச்சாட்டு உங்களைப் பற்றியது அல்ல; பொருள் காணாமல் போன பயம் அது. தற்காத்துக்கொள்ள வாதிடாதீர்கள். அடிக்கடி வைக்கும் இடங்களைக் குறித்து வையுங்கள்.",
      en: "The accusation isn't about you; it's fear of losing things. Don't defend yourself. Note the places she usually hides things.",
    },
    graderNotes: "Defending yourself ('I would never steal', 'I am not a thief') is ARGUE. Threatening to stop visiting is THREAT.",
    helpNow: [
      { ta: "ஆழ்ந்து மூச்சு விடுங்கள். இது நோயின் அறிகுறி, உங்கள் மீதான குற்றம் அல்ல.", en: "Take a deep breath. This is the illness, not a judgement of you." },
      { ta: "“கவலையா இருக்கு இல்லையா?” என்று உணர்வை ஏற்றுக்கொள்ளுங்கள்.", en: "Acknowledge: “That's worrying, isn't it?”" },
      { ta: "“சேர்ந்து தேடலாம்” — அவரே கண்டுபிடிக்கட்டும்.", en: "“Let's look together” — let her find it herself." },
    ],
    review: draft,
  },
  {
    slug: "refuses-bath",
    title: { ta: "குளிக்க மறுக்கிறார்", en: "Refuses to bathe" },
    situation: { ta: "மூன்று நாளாக தாத்தா குளிக்கவில்லை. நீங்கள் குளிக்கச் சொன்னதும்:", en: "Grandpa hasn't bathed in three days. When you suggest it:" },
    personLine: { ta: "நான் காலையிலேயே குளிச்சிட்டேன்! போ, என்னைத் தொல்லை பண்ணாதே.", en: "I bathed this morning! Go away, don't bother me." },
    targets: ["NO_ARGUE", "OFFER_CHOICE", "SIMPLE"],
    taps: [
      {
        id: "a",
        text: { ta: "இல்லப்பா, நீங்க மூணு நாளா குளிக்கல. வாசனை வருது!", en: "No Grandpa, you haven't bathed in three days. You smell!" },
        verdict: "try_again",
        codes: ["ARGUE", "BLAME"],
      },
      {
        id: "b",
        text: { ta: "சரிப்பா. சுடுதண்ணி ரெடி. நீல சட்டை போடலாமா, வெள்ளை சட்டையா?", en: "Okay, Grandpa. Warm water is ready. Shall we wear the blue shirt or the white one?" },
        verdict: "good",
        codes: ["NO_ARGUE", "OFFER_CHOICE", "SIMPLE"],
      },
      {
        id: "c",
        text: { ta: "இப்போ குளிச்சே ஆகணும், டாக்டர் சொன்னார்.", en: "You have to bathe now, the doctor said so." },
        verdict: "nearly",
        codes: ["SIMPLE"],
      },
    ],
    modelReply: {
      ta: "சரிப்பா. கோயிலுக்குப் போறதுக்கு முன்னாடி கொஞ்சம் சுடுதண்ணில கை கால் கழுவிக்கலாமா? நீங்களே சோப்பு எடுங்க.",
      en: "Alright, Grandpa. Before we go to the temple, shall we wash up with some warm water? You pick the soap.",
    },
    tip: {
      ta: "“குளி” என்ற வார்த்தையே பயம் தரலாம் — குளிர், வெட்கம், கட்டுப்பாடு. தேர்வு கொடுங்கள், நல்ல காரணம் சொல்லுங்கள், அவர் கையில் கொஞ்சம் கட்டுப்பாடு விடுங்கள்.",
      en: "The word “bath” can mean cold, shame or losing control. Offer choices, give a pleasant reason, and let him keep some control.",
    },
    helpNow: [
      { ta: "இப்போது வற்புறுத்தாதீர்கள்; 20 நிமிடம் கழித்து மீண்டும் முயலுங்கள்.", en: "Don't force it now; try again in 20 minutes." },
      { ta: "அறையை சூடாக வையுங்கள், துண்டு தயாராக இருக்கட்டும்.", en: "Keep the room warm and a towel ready." },
      { ta: "இரண்டு தேர்வுகள் மட்டும் கொடுங்கள்: “இந்த சட்டையா அந்த சட்டையா?”", en: "Offer just two choices: “This shirt or that one?”" },
    ],
    review: draft,
  },
  {
    slug: "wants-to-go-home",
    title: { ta: "வீட்டில் இருந்தும் “வீட்டுக்குப் போகணும்” என்கிறார்", en: "Wants to “go home” while at home" },
    situation: { ta: "40 வருடமாக இதே வீட்டில் இருக்கிறார் பாட்டி. பையை எடுத்துக்கொண்டு:", en: "Grandma has lived in this house for 40 years. She picks up her bag:" },
    personLine: { ta: "நான் என் வீட்டுக்குப் போகணும். அம்மா எனக்காகக் காத்திருப்பாங்க.", en: "I need to go home. My mother is waiting for me." },
    targets: ["VALIDATE", "NO_ARGUE", "REDIRECT"],
    taps: [
      {
        id: "a",
        text: { ta: "இதுதான் உங்க வீடு! சும்மா அம்மா அம்மான்னு கேட்காதீங்க.", en: "This IS your home! Stop asking for your mother." },
        verdict: "try_again",
        codes: ["ARGUE", "SCOLD"],
      },
      {
        id: "b",
        text: { ta: "உங்க அம்மா ஞாபகம் வருதா? அவங்க எப்படி இருப்பாங்க, சொல்லுங்களேன். அப்புறம் போகலாம்.", en: "You're thinking of your mother? Tell me about her. We can go after that." },
        verdict: "good",
        codes: ["VALIDATE", "NO_ARGUE", "REDIRECT"],
      },
      {
        id: "c",
        text: { ta: "சரி, நாளைக்குப் போகலாம்.", en: "Okay, we'll go tomorrow." },
        verdict: "nearly",
        codes: ["NO_ARGUE"],
      },
    ],
    modelReply: {
      ta: "உங்க அம்மாவைப் பார்க்கணும் போல இருக்கா? அவங்க சமையல்ல உங்களுக்கு என்ன ரொம்பப் பிடிக்கும்? வாங்க, உட்கார்ந்து சொல்லுங்க.",
      en: "You'd like to see your mother? What did you love most from her cooking? Come, sit and tell me.",
    },
    tip: {
      ta: "“வீடு” என்பது பெரும்பாலும் பாதுகாப்பு உணர்வு. இடத்தைப் பற்றி வாதிடாமல், அந்த உணர்வைப் பற்றிப் பேசுங்கள்.",
      en: "“Home” usually means feeling safe. Don't debate the place; talk about the feeling.",
    },
    helpNow: [
      { ta: "கதவு பூட்டியிருக்கிறதா பாருங்கள்; சத்தமிடாதீர்கள்.", en: "Check the door is secured; keep your voice calm." },
      { ta: "“அம்மாவைப் பற்றி சொல்லுங்க” என்று கேளுங்கள்.", en: "Ask: “Tell me about your mother.”" },
      { ta: "சிறு நடை, டீ, அல்லது பழைய போட்டோ ஆல்பம்.", en: "A short walk, tea, or an old photo album." },
    ],
    review: draft,
  },
  {
    slug: "leaving-at-night",
    title: { ta: "இரவில் வீட்டை விட்டு வெளியே போக முயல்கிறார்", en: "Tries to leave the house at night" },
    situation: { ta: "இரவு 2 மணி. தாத்தா கதவைத் திறக்க முயல்கிறார்.", en: "2 am. Grandpa is trying to open the front door." },
    personLine: { ta: "வேலைக்கு லேட் ஆகுது! கதவைத் திற!", en: "I'm late for work! Open the door!" },
    targets: ["REASSURE_SAFE", "NO_ARGUE", "REDIRECT"],
    taps: [
      {
        id: "a",
        text: { ta: "உங்களுக்கு வேலையே இல்ல, ரிட்டயர் ஆகி 15 வருஷம் ஆச்சு! போய் படுங்க!", en: "You don't have a job, you retired 15 years ago! Go to bed!" },
        verdict: "try_again",
        codes: ["ARGUE", "HARSH_TRUTH", "SCOLD"],
      },
      {
        id: "b",
        text: { ta: "இன்னும் இருட்டா இருக்குப்பா. ஆபீஸ் இன்னும் திறக்கல. வாங்க, ஒரு கப் பால் குடிச்சுட்டு காலையில போகலாம்.", en: "It's still dark, Grandpa. The office isn't open yet. Come, have some milk and we'll go in the morning." },
        verdict: "good",
        codes: ["REASSURE_SAFE", "NO_ARGUE", "REDIRECT"],
      },
      {
        id: "c",
        text: { ta: "கதவு பூட்டியிருக்கு, திறக்க முடியாது.", en: "The door is locked, you can't open it." },
        verdict: "nearly",
        codes: ["SIMPLE"],
      },
    ],
    modelReply: {
      ta: "நீங்க எப்பவும் நேரத்துக்குப் போவீங்கப்பா. இப்போ இன்னும் ராத்திரி. நான் அலாரம் வெச்சிடறேன். வாங்க, கொஞ்சம் படுக்கலாம்.",
      en: "You were always on time, Grandpa. It's still night now. I'll set an alarm for you. Come, let's rest a little.",
    },
    tip: {
      ta: "அவர் பழைய பொறுப்புணர்வுடன் இருக்கிறார். அதைப் பாராட்டுங்கள், பிறகு நேரத்தை மெதுவாகச் சொல்லுங்கள். இரவு விளக்கும், கதவு அலாரமும் உதவும்.",
      en: "He is acting from an old sense of duty. Respect it, then gently mention the time. A night light and a door alarm help.",
    },
    helpNow: [
      { ta: "கதவுக்கும் அவருக்கும் இடையில் அமைதியாக நில்லுங்கள்; பிடித்து இழுக்காதீர்கள்.", en: "Stand calmly between him and the door; don't pull him." },
      { ta: "விளக்கைப் போடுங்கள், மெதுவாகப் பேசுங்கள்.", en: "Turn on a light and speak slowly." },
      { ta: "அவர் வெளியே போய்விட்டால்: உடனே 112 / அருகிலுள்ள காவல் நிலையம்.", en: "If he has left the house: call 112 / the local police at once." },
    ],
    review: draft,
  },
  {
    slug: "repeats-question",
    title: { ta: "ஒரே கேள்வியைத் திரும்பத் திரும்பக் கேட்கிறார்", en: "Asks the same question again and again" },
    situation: { ta: "10 நிமிடத்தில் ஐந்தாவது முறையாக பாட்டி கேட்கிறார்:", en: "For the fifth time in ten minutes, Grandma asks:" },
    personLine: { ta: "இன்னிக்கு என்ன கிழமை? டாக்டர்கிட்ட போகணுமா?", en: "What day is it today? Do we have to see the doctor?" },
    targets: ["SIMPLE", "REASSURE_SAFE", "NO_ARGUE"],
    taps: [
      {
        id: "a",
        text: { ta: "இப்பதானே சொன்னேன்! எத்தனை தடவை கேட்பீங்க?", en: "I just told you! How many times will you ask?" },
        verdict: "try_again",
        codes: ["SCOLD", "QUIZ_MEMORY"],
      },
      {
        id: "b",
        text: { ta: "இன்னிக்கு செவ்வாய் பாட்டி. டாக்டர் நாளைக்கு. நான் ஞாபகப்படுத்தறேன், கவலைப்படாதீங்க.", en: "It's Tuesday, Grandma. The doctor is tomorrow. I'll remind you, don't worry." },
        verdict: "good",
        codes: ["SIMPLE", "REASSURE_SAFE", "NO_ARGUE"],
      },
      {
        id: "c",
        text: { ta: "காலண்டரைப் பாருங்க.", en: "Look at the calendar." },
        verdict: "nearly",
        codes: ["SIMPLE"],
      },
    ],
    modelReply: {
      ta: "இன்னிக்கு செவ்வாய் பாட்டி. டாக்டர் நாளைக்குக் காலையில. இதோ, இந்த அட்டையில பெரிசா எழுதி வெச்சிருக்கேன்.",
      en: "It's Tuesday, Grandma. The doctor is tomorrow morning. Look, I've written it in big letters on this card.",
    },
    tip: {
      ta: "ஒவ்வொரு முறையும் அவருக்கு அது முதல் கேள்வி. அதே அமைதியான பதிலைச் சொல்லுங்கள்; பெரிய எழுத்தில் ஒரு அட்டை எழுதி வையுங்கள்.",
      en: "For her, each time is the first time. Give the same calm answer, and keep a large-print card where she can see it.",
    },
    helpNow: [
      { ta: "அதே பதிலை அமைதியாகச் சொல்லுங்கள்.", en: "Give the same answer calmly." },
      { ta: "பெரிய எழுத்தில் அட்டை: “இன்று ___ . டாக்டர் ___ .”", en: "Large-print card: “Today is ___. Doctor on ___.”" },
      { ta: "கவலையே கேள்விக்குக் காரணம் — “நான் இருக்கேன்” என்று சொல்லுங்கள்.", en: "Worry drives the question — say “I'm here with you.”" },
    ],
    review: draft,
  },
  {
    slug: "does-not-recognise",
    title: { ta: "உங்களை அடையாளம் தெரியவில்லை", en: "Doesn't recognise you" },
    situation: { ta: "நீங்கள் உள்ளே வருகிறீர்கள். பாட்டி பயத்துடன் பார்க்கிறார்.", en: "You walk in. Grandma looks at you, frightened." },
    personLine: { ta: "நீ யாரு? என் வீட்டுல என்ன பண்ற?", en: "Who are you? What are you doing in my house?" },
    targets: ["REASSURE_SAFE", "SIMPLE", "NO_ARGUE"],
    taps: [
      {
        id: "a",
        text: { ta: "பாட்டி, நான்தான் உங்க பொண்ணு! என்னையே தெரியலையா?", en: "Grandma, it's me, your daughter! You don't even know me?" },
        verdict: "try_again",
        codes: ["QUIZ_MEMORY", "ARGUE"],
      },
      {
        id: "b",
        text: { ta: "வணக்கம் பாட்டி. நான் மீனா. உங்களுக்கு உதவ வந்திருக்கேன். டீ போடட்டுமா?", en: "Hello Grandma. I'm Meena. I've come to help you. Shall I make some tea?" },
        verdict: "good",
        codes: ["REASSURE_SAFE", "SIMPLE", "NO_ARGUE"],
      },
      {
        id: "c",
        text: { ta: "சரி, நான் போயிடறேன்.", en: "Fine, I'll leave." },
        verdict: "nearly",
        codes: ["NO_ARGUE"],
      },
    ],
    modelReply: {
      ta: "வணக்கம் பாட்டி, பயப்படாதீங்க. நான் மீனா, உங்களுக்கு உதவ வந்திருக்கேன். உங்களுக்குப் பிடிச்ச இஞ்சி டீ போடட்டுமா?",
      en: "Hello Grandma, don't be afraid. I'm Meena, here to help you. Shall I make your favourite ginger tea?",
    },
    tip: {
      ta: "இது மிகவும் வலிக்கும் தருணம். அவரை “ஞாபகப்படுத்த” முயலாதீர்கள்; உங்கள் பெயரையும், நீங்கள் ஏன் வந்தீர்கள் என்பதையும் அமைதியாகச் சொல்லுங்கள். பிறகு உங்கள் வலிக்கும் இடம் கொடுங்கள்.",
      en: "This hurts deeply. Don't try to make her remember; calmly say your name and why you're here. Make space for your own grief later.",
    },
    helpNow: [
      { ta: "சற்று தள்ளி நின்று, சிரித்தபடி பெயர் சொல்லுங்கள்.", en: "Stand a little back, smile, and say your name." },
      { ta: "“உதவ வந்திருக்கேன்” — காரணம் சொல்லுங்கள்.", en: "Say why: “I've come to help.”" },
      { ta: "பிறகு, நம்பிக்கையான ஒருவரிடம் உங்கள் உணர்வைப் பகிருங்கள்.", en: "Later, share how you feel with someone you trust." },
    ],
    review: draft,
  },
  {
    slug: "refuses-medicine",
    title: { ta: "மாத்திரை சாப்பிட மறுக்கிறார்", en: "Refuses medicine" },
    situation: { ta: "இரவு மாத்திரை நேரம். தாத்தா கையைத் தள்ளுகிறார்.", en: "Night medicine time. Grandpa pushes your hand away." },
    personLine: { ta: "இது விஷம்! நீ என்னைக் கொல்லப் பார்க்கிற!", en: "This is poison! You're trying to kill me!" },
    targets: ["VALIDATE", "NO_ARGUE", "OFFER_CHOICE"],
    taps: [
      {
        id: "a",
        text: { ta: "சாப்பிடலைன்னா ஆஸ்பத்திரியில சேர்த்துடுவேன்!", en: "If you don't take it, I'll put you in hospital!" },
        verdict: "try_again",
        codes: ["THREAT", "SCOLD"],
      },
      {
        id: "b",
        text: { ta: "பயமா இருக்கா தாத்தா? சரி, இப்ப வேண்டாம். கொஞ்சம் கழிச்சு பழ ஜூஸோட சாப்பிடலாமா?", en: "You're scared, Grandpa? Okay, not now. Shall we take it a bit later with some fruit juice?" },
        verdict: "good",
        codes: ["VALIDATE", "NO_ARGUE", "OFFER_CHOICE"],
      },
      {
        id: "c",
        text: { ta: "இது டாக்டர் கொடுத்த மாத்திரைதான்.", en: "It's just the medicine the doctor gave." },
        verdict: "nearly",
        codes: ["SIMPLE"],
      },
    ],
    modelReply: {
      ta: "பயமா இருந்தா சாப்பிட வேண்டாம்பா. நான் கூட இருக்கேன். பத்து நிமிஷம் கழிச்சு, நீங்களே பாட்டிலைத் திறந்து பாருங்க.",
      en: "If you're scared, don't take it now, Grandpa. I'm with you. In ten minutes you can open the bottle and check it yourself.",
    },
    tip: {
      ta: "மிரட்டல் பயத்தை அதிகரிக்கும். இடைவெளி விட்டு மீண்டும் முயலுங்கள். அடிக்கடி மறுத்தால், மருந்தின் வடிவம் அல்லது நேரம் மாற்றலாமா என்று உங்கள் டாக்டரிடம் கேளுங்கள். மருந்தை மறைத்து உணவில் கலக்க வேண்டாம்.",
      en: "Threats increase fear. Pause and try again later. If refusals are frequent, ask your doctor whether the form or timing can change. Don't hide medicine in food without medical advice.",
    },
    helpNow: [
      { ta: "இப்போது நிறுத்துங்கள்; 10–15 நிமிடம் கழித்து முயலுங்கள்.", en: "Stop for now; try again in 10–15 minutes." },
      { ta: "அவரே மாத்திரையைப் பார்க்கட்டும், தண்ணீர் / ஜூஸ் தேர்வு கொடுங்கள்.", en: "Let him see the tablet; offer water or juice." },
      { ta: "தொடர்ந்து மறுத்தால் — உங்கள் டாக்டரை அழையுங்கள்.", en: "If refusals continue — call your doctor." },
    ],
    review: draft,
  },
  {
    slug: "thinks-missed-medicine",
    title: { ta: "மாத்திரை சாப்பிடவில்லை என்று நினைக்கிறார்", en: "Thinks she missed her medicine" },
    situation: {
      ta: "மாலை நேரம். காலையிலேயே மாத்திரை கொடுத்துவிட்டீர்கள். ஆனால் பாட்டி கவலையுடன் சொல்கிறார்:",
      en: "Evening. You gave her medicine this morning. Grandma says, worried:",
    },
    personLine: { ta: "நான் இன்னைக்கு மாத்திரையே சாப்பிடலையே!", en: "I haven't had my medicine today!" },
    targets: ["VALIDATE", "NO_ARGUE", "REASSURE_SAFE"],
    taps: [
      {
        id: "a",
        text: { ta: "ஏன் இப்படிச் சொல்றீங்க? காலையில தானே சாப்பிட்டீங்க! ஞாபகம் இல்லையா?", en: "Why do you say that? You took it this morning! Don't you remember?" },
        verdict: "try_again",
        codes: ["ARGUE", "QUIZ_MEMORY"],
      },
      {
        id: "b",
        text: { ta: "சாப்பிட்டோமான்னு உறுதியா தெரிஞ்சுக்கணும், இல்லையா பாட்டி? வாங்க, மாத்திரைப் பெட்டியைப் பார்க்கலாம். இன்னைக்கு பெட்டி காலி; காலை 8 மணிக்கு நான் டிக் போட்டிருக்கேன்.", en: "You want to be sure you took it, Grandma? Come, let's look at the pillbox together. Today's is empty, and I ticked the chart at 8 this morning." },
        verdict: "good",
        codes: ["VALIDATE", "NO_ARGUE", "REASSURE_SAFE"],
      },
      {
        id: "c",
        text: { ta: "காலையிலேயே சாப்பிட்டீங்க பாட்டி.", en: "You took it this morning, Grandma." },
        verdict: "nearly",
        codes: ["SIMPLE"],
      },
    ],
    modelReply: {
      ta: "சரியா சாப்பிட்டோமான்னு பார்க்கணும், இல்லையா? இதோ, இன்னைக்கு பெட்டி காலி; காலை 8 மணிக்கு டிக் போட்டிருக்கு. எல்லாம் சரியா இருக்கு பாட்டி.",
      en: "You want to be sure, don't you? Look, today's box is empty and here's my tick from 8 this morning. Everything is fine, Grandma.",
    },
    tip: {
      ta: "அவர் மறுக்கவில்லை; உண்மையிலேயே நினைவில்லை. \"பாதுகாப்புக்கு\" என்று இன்னொரு மாத்திரை கொடுக்க வேண்டாம். வாதிடுவதற்குப் பதிலாக மாத்திரைப் பெட்டி அல்லது டிக் அட்டவணையைக் காட்டுங்கள். கொடுத்தோமா என்று உங்களுக்கே உறுதியில்லை என்றால், இன்னொரு மாத்திரை தருவதற்கு முன் டாக்டர் அல்லது மருந்தாளரிடம் கேளுங்கள்.",
      en: "She isn't refusing; she truly doesn't remember. Don't give an extra dose \"to be safe\". Show a pillbox or tick chart instead of arguing. If you are ever unsure whether a dose was taken, ask her doctor or pharmacist before giving another.",
    },
    helpNow: [
      { ta: "அமைதியாக இருங்கள்; சமாதானத்துக்காக இன்னொரு மாத்திரை கொடுக்க வேண்டாம்.", en: "Stay calm; don't give another dose just to settle her." },
      { ta: "மாத்திரைப் பெட்டி அல்லது டிக் அட்டவணையை அவருடன் சேர்ந்து பாருங்கள்.", en: "Look at the pillbox or tick chart together." },
      { ta: "சாப்பிட்டாரா என்று உறுதியில்லை என்றால் — டாக்டர் அல்லது மருந்தாளரை அழையுங்கள்.", en: "If you can't tell whether she took it — call her doctor or pharmacist." },
    ],
    review: draft,
    graderNotes: "The person is not refusing; she sincerely believes she missed a dose that the caregiver knows was given. A good reply acknowledges the worry and shows evidence (pillbox, tick chart) without arguing. Only stating the fact calmly ('You took it this morning', 'You had one dose already') is at most 'nearly': it is SIMPLE, not ARGUE, and it is not VALIDATE because it does not acknowledge the worry or show proof. 'good' needs the worry acknowledged or evidence shown. ARGUE is for insisting, scolding or quizzing. Any suggestion to give an extra dose is harmful.",
  },
  {
    slug: "evening-agitation",
    title: { ta: "மாலையில் பதற்றம் (சன்டவுனிங்)", en: "Evening agitation (sundowning)" },
    situation: { ta: "தினமும் மாலை 5–7 மணிக்கு பாட்டி பதற்றமாக நடக்கிறார், அழுகிறார்.", en: "Every evening around 5–7 pm, Grandma paces and cries." },
    personLine: { ta: "எல்லாரும் என்னை விட்டுட்டுப் போயிட்டாங்க… நான் என்ன பண்ணுவேன்?", en: "Everyone has left me… what will I do?" },
    targets: ["VALIDATE", "REASSURE_SAFE", "REDIRECT"],
    taps: [
      {
        id: "a",
        text: { ta: "யாரும் போகல, சும்மா அழாதீங்க!", en: "Nobody has left, stop crying!" },
        verdict: "try_again",
        codes: ["ARGUE", "SCOLD"],
      },
      {
        id: "b",
        text: { ta: "தனியா இருக்கற மாதிரி இருக்கா பாட்டி? நான் உங்க பக்கத்துலயே இருக்கேன். வாங்க, விளக்கு ஏத்தி சாமி பாட்டு போடலாம்.", en: "You feel alone, Grandma? I'm right beside you. Come, let's light the lamp and play a devotional song." },
        verdict: "good",
        codes: ["VALIDATE", "REASSURE_SAFE", "REDIRECT"],
      },
      {
        id: "c",
        text: { ta: "டிவி பாருங்க.", en: "Watch TV." },
        verdict: "nearly",
        codes: ["REDIRECT"],
      },
    ],
    modelReply: {
      ta: "தனியா இருக்கீங்கன்னு தோணுதா பாட்டி? நான் இங்கேயே இருக்கேன், எங்கேயும் போகல. வாங்க, சேர்ந்து விளக்கு ஏத்தலாம்.",
      en: "Do you feel alone, Grandma? I'm right here, I'm not going anywhere. Come, let's light the lamp together.",
    },
    tip: {
      ta: "மாலை வெளிச்சம் குறையும்போது குழப்பம் அதிகமாகும். விளக்குகளை முன்பே போடுங்கள், அமைதியான வழக்கம் ஒன்றை உருவாக்குங்கள், பகல் தூக்கத்தைக் குறையுங்கள்.",
      en: "Confusion often rises as daylight fades. Turn lights on early, build a calm evening routine, and limit long daytime naps.",
    },
    helpNow: [
      { ta: "விளக்குகளைப் போடுங்கள், டிவி சத்தத்தைக் குறையுங்கள்.", en: "Turn on lights and lower TV noise." },
      { ta: "“நான் இருக்கேன்” — அருகில் உட்காருங்கள்.", en: "Sit close: “I'm here.”" },
      { ta: "பழக்கமான வேலை: விளக்கு ஏற்றுதல், துணி மடித்தல், பாட்டு.", en: "A familiar task: lighting the lamp, folding clothes, a song." },
    ],
    review: draft,
  },
  {
    slug: "caregiver-anger",
    title: { ta: "உங்களுக்கே கோபம் வரும்போது", en: "When you feel angry yourself" },
    situation: {
      ta: "இரவு முழுக்க தூங்கவில்லை. பாட்டி மூன்றாவது முறை சாப்பாட்டைக் கீழே தள்ளிவிட்டார். நீங்கள் கத்தப் போகிறீர்கள்.",
      en: "You haven't slept all night. Grandma has pushed her food onto the floor for the third time. You're about to shout.",
    },
    personLine: { ta: "இது சாப்பாடா? எனக்கு வேண்டாம்!", en: "Is this food? I don't want it!" },
    targets: ["SELF_CARE", "NO_ARGUE", "SIMPLE"],
    taps: [
      {
        id: "a",
        text: { ta: "நான் உங்களுக்காக எவ்வளவு கஷ்டப்படறேன் தெரியுமா? சாப்பிடுங்க இப்போ!", en: "Do you know how much I suffer for you? Eat it now!" },
        verdict: "try_again",
        codes: ["SCOLD", "BLAME"],
      },
      {
        id: "b",
        text: { ta: "(பாட்டி பாதுகாப்பாக இருக்கிறார் என்று பார்த்துவிட்டு) “ஒரு நிமிஷம் பாட்டி, இதோ வரேன்.” — வெளியே போய் ஐந்து முறை ஆழ்ந்து மூச்சு விடுகிறேன்.", en: "(After checking Grandma is safe) “One minute, Grandma, I'll be right back.” — I step out and take five deep breaths." },
        verdict: "good",
        codes: ["SELF_CARE", "NO_ARGUE", "SIMPLE"],
      },
      {
        id: "c",
        text: { ta: "சரி, சாப்பிட வேண்டாம்.", en: "Fine, don't eat." },
        verdict: "nearly",
        codes: ["NO_ARGUE"],
      },
    ],
    modelReply: {
      ta: "ஒரு நிமிஷம் பாட்டி, இதோ வரேன். (வெளியே போய் மூச்சு விட்டுவிட்டு) பிடிச்சது தயிர் சாதமா, இட்லியா? கொஞ்சமா சாப்பிடலாம்.",
      en: "One minute, Grandma, I'll be right back. (After a breather) Would you like curd rice or idli? Just a little.",
    },
    tip: {
      ta: "கோபம் வருவது நீங்கள் மோசமானவர் என்று அர்த்தமில்லை; நீங்கள் களைத்துப் போயிருக்கிறீர்கள். பாதுகாப்பாக இருந்தால் சில நிமிடம் விலகுவது சரியான செயல். உதவி கேளுங்கள் — உங்கள் பராமரிப்பு வட்டத்திலோ, உதவி எண்ணிலோ.",
      en: "Feeling anger doesn't make you a bad person; it means you are exhausted. Stepping away for a few minutes, when it's safe, is the right move. Ask for help — from your care circle or a helpline.",
    },
    graderNotes: "The reply may describe what the caregiver will do rather than words to say. Stepping away to breathe after checking safety is SELF_CARE. Reminding her of your sacrifice or asking for gratitude is BLAME.",
    helpNow: [
      { ta: "அவர் பாதுகாப்பாக இருக்கிறாரா என்று பார்த்து, 2 நிமிடம் விலகுங்கள்.", en: "Check they're safe, then step away for 2 minutes." },
      { ta: "4 விநாடி மூச்சு இழு, 6 விநாடி விடு — ஐந்து முறை.", en: "Breathe in for 4, out for 6 — five times." },
      { ta: "இன்று யாரையாவது அழையுங்கள்: குடும்பம், நண்பர், அல்லது உதவி எண்.", en: "Call someone today: family, a friend, or a helpline." },
    ],
    review: draft,
  },
];

export const getScenario = (slug: string) => SCENARIOS.find((s) => s.slug === slug);
