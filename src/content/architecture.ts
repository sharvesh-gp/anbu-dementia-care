import type { Text } from "./rubric";

// Content for the public "How it works" page: services, layers and connections.

export type NodeId =
  | "caregiver" | "family" | "trainer" | "bee"
  | "web" | "ask" | "help"
  | "auth" | "db" | "rls"
  | "api" | "agentcore" | "nova" | "rules"
  | "transcribe" | "polly" | "connector"
  | "logs" | "uptime";

export interface ArchNode {
  id: NodeId;
  layer: number;
  name: Text;
  service?: string; // AWS / product name, shown in English in both languages
  role: Text;
  links: NodeId[];
}

export const LAYERS: Text[] = [
  { ta: "மனிதர்கள் மற்றும் சாதனம்", en: "People and device" },
  { ta: "பயன்பாடு", en: "Experience" },
  { ta: "அடையாளம் மற்றும் தரவு", en: "Identity and data" },
  { ta: "AI முகவர்கள்", en: "AI agents" },
  { ta: "குரல் மற்றும் Bee", en: "Voice and Bee" },
  { ta: "இயக்கம்", en: "Operations" },
];

export const NODES: ArchNode[] = [
  { id: "caregiver", layer: 0, name: { ta: "பராமரிப்பாளர்", en: "Caregiver" }, role: { ta: "தமிழில் அல்லது ஆங்கிலத்தில், குரலால், எழுத்தால் அல்லது தொடுவதன் மூலம் பயிற்சி செய்கிறார்.", en: "Practises in Tamil or English, by voice, typing or tapping." }, links: ["web", "bee"] },
  { id: "family", layer: 0, name: { ta: "குடும்பம்", en: "Family" }, role: { ta: "குறியீட்டால் பராமரிப்பு வட்டத்தில் சேர்கிறார்; “எது உதவியது” குறிப்புகளை மட்டும் பார்க்கிறார்.", en: "Joins the care circle with a code; sees only the circle's notes." }, links: ["web"] },
  { id: "trainer", layer: 0, name: { ta: "NGO பயிற்றுநர்", en: "NGO trainer" }, role: { ta: "ஒப்புக்கொண்ட உறுப்பினர்களின் மொத்த எண்களையும், பகிரப்பட்ட உறுதியில்லாத பதில்களையும் மட்டும் பார்க்கிறார்.", en: "Sees only totals from members who opted in, and unclear answers they chose to share." }, links: ["web"] },
  { id: "bee", layer: 0, name: { ta: "Bee அணிகலன்", en: "Bee wearable" }, service: "Amazon Bee", role: { ta: "வீட்டில் பாட்டியுடனான உண்மையான உரையாடல்களைப் பதிவு செய்து, Bee Private Compute-இல் எழுத்தாக்குகிறது. ஆடியோ சேமிக்கப்படாது.", en: "Captures real conversations with Grandma at home and transcribes them in Bee Private Compute. Audio is not stored." }, links: ["connector"] },

  { id: "web", layer: 1, name: { ta: "அன்பு இணைய செயலி", en: "Anbu web app" }, service: "AWS Amplify Hosting (Gen 3)", role: { ta: "Next.js பக்கங்கள், CDN, நிர்வகிக்கப்பட்ட firewall. மும்பை பகுதி, இலவச Basic திட்டம்.", en: "Next.js pages on Amplify's CDN with the managed firewall. Mumbai region, free Basic plan." }, links: ["auth", "db", "api", "transcribe", "polly"] },
  { id: "ask", layer: 1, name: { ta: "அன்புவிடம் கேளுங்கள்", en: "Ask Anbu" }, service: "Transcribe + AgentCore (Nova 2 Lite) + Polly", role: { ta: "பெரியவர் பேசிக் கேட்கிறார்; Bee கேட்ட குறிப்புகளிலிருந்து மட்டும், நேரத்துடன் பதில். மருந்து, பணம், அவசரம் — நிலையான பாதுகாப்பான பதில்கள்.", en: "The elder asks aloud; answers come only from Bee notes, with the time. Medicine, money and emergencies get fixed safe replies." }, links: ["api", "agentcore", "transcribe", "polly", "db"] },
  { id: "help", layer: 1, name: { ta: "இப்போது உதவி", en: "Help right now" }, role: { ta: "நிலையான, பரிசீலிக்கப்பட்ட மூன்று படிகள். AI இல்லை, உள்நுழைவு தேவையில்லை.", en: "Static, reviewed three-step cards. No AI, no sign-in needed." }, links: ["web"] },

  { id: "auth", layer: 2, name: { ta: "உள்நுழைவு", en: "Sign-in" }, service: "Amplify backend auth", role: { ta: "மின்னஞ்சல் மற்றும் கடவுச்சொல். ஒவ்வொரு கோரிக்கையும் பயனரின் JWT உடன்.", en: "Email and password. Every request carries the user's JWT." }, links: ["db", "api"] },
  { id: "db", layer: 2, name: { ta: "PostgreSQL", en: "PostgreSQL" }, service: "Amplify backend database + Data API", role: { ta: "பயிற்சிகள், அட்டவணை, வட்டங்கள், ஒப்புதல்கள், Bee தருணங்கள். ஒவ்வொரு அட்டவணையிலும் RLS.", en: "Attempts, review schedule, circles, consents and Bee moments. Row-level security on every table." }, links: ["rls"] },
  { id: "rls", layer: 2, name: { ta: "வரி நிலை பாதுகாப்பு", en: "Row-level security" }, service: "Postgres RLS policies", role: { ta: "தனியுரிமை விதிகள் தரவுத்தளத்திலேயே: உரிமையாளர், வட்டம், ஒப்புதல், குறைந்தது 3 பேர் என்ற மொத்தம். 55 சோதனைகள் நிரூபிக்கின்றன.", en: "The privacy model lives in the database: owner, circle, consent, minimum-3 aggregates. 55 end-to-end checks prove it." }, links: ["db"] },

  { id: "api", layer: 3, name: { ta: "சர்வர் வழிகள்", en: "Server routes" }, service: "Amplify compute (Next.js route handlers)", role: { ta: "/api/grade, /api/ask, /api/transcribe-url. பயனராகவே செயல்படுகின்றன (service role இல்லை). தினசரி வரம்பு.", en: "/api/grade, /api/ask and /api/transcribe-url. Act as the signed-in user (never service role), with daily quotas." }, links: ["rules", "agentcore", "db", "transcribe"] },
  { id: "agentcore", layer: 3, name: { ta: "அன்பு முகவர்கள்", en: "Anbu agents" }, service: "Amazon Bedrock AgentCore Runtime + Strands Agents", role: { ta: "நான்கு Strands முகவர்கள்: தருணம் கண்டுபிடிப்பான், பதில் பயிற்சியாளர், குறிப்பு எழுதுபவர், நினைவு பதிலாளர். ஒவ்வொரு கோரிக்கைக்கும் தனி microVM அமர்வு; நிலை எதுவும் சேமிக்கப்படாது.", en: "Four Strands agents: Moment finder, Reply coach, Note writer and Memory answerer. Each request gets its own isolated microVM session; no state is kept." }, links: ["nova"] },
  { id: "rules", layer: 3, name: { ta: "விதி அடுக்கு", en: "Rule layer" }, role: { ta: "தெளிவாகத் தீங்கான சொற்றொடர்களை (தமிழ், ஆங்கிலம்) மாடலுக்கு முன்பே பிடிக்கிறது. மாடல் இதை மாற்ற முடியாது.", en: "Catches clearly harmful phrasing in Tamil and English before any model call. The model cannot overrule it." }, links: ["nova"] },
  { id: "nova", layer: 3, name: { ta: "Amazon Nova 2 Lite", en: "Amazon Nova 2 Lite" }, service: "Amazon Bedrock", role: { ta: "பதிலை rubric குறியீடுகளாக மட்டும் வகைப்படுத்துகிறது. பயனர் படிக்கும் எந்த வார்த்தையையும் எழுதாது. உறுதியில்லாவிட்டால் சொல்லும்.", en: "Classifies the reply into rubric codes only. Never writes words users read. Says so when unsure." }, links: [] },

  { id: "transcribe", layer: 4, name: { ta: "பேச்சு → எழுத்து", en: "Speech to text" }, service: "Amazon Transcribe streaming", role: { ta: "ta-IN, en-IN. உலாவியிலிருந்து நேரடியாக, 5 நிமிட presigned இணைப்பில். ஆடியோ சேமிக்கப்படாது.", en: "ta-IN and en-IN, straight from the browser over a 5-minute presigned URL. Audio is never stored." }, links: [] },
  { id: "polly", layer: 4, name: { ta: "குரல்", en: "Voice" }, service: "Amazon Polly (neural, Kajal)", role: { ta: "ஆங்கிலக் குரல்கள் ஒருமுறை உருவாக்கப்பட்டு CDN-இல். தமிழுக்கு Polly குரல் இல்லை, எனவே தன்னார்வலர் பதிவுகள்.", en: "English voices rendered once to the CDN. Polly has no Tamil voice, so Tamil is recorded by volunteers." }, links: ["web"] },
  { id: "connector", layer: 4, name: { ta: "Anbu–Bee இணைப்பி", en: "Anbu–Bee connector" }, service: "Bee CLI + AgentCore agents", role: { ta: "உங்கள் கணினியில், உங்கள் Bee உள்நுழைவில், குடும்ப ஒப்புதலுக்குப் பிறகு இயங்குகிறது. வரம்பிடப்பட்ட உரையாடல்களை முகவர்களுக்கு செயலாக்கத்திற்காக அனுப்பி, அந்த இரண்டு வரிகளை மட்டும் உங்கள் கணக்கில் சேமிக்கிறது. Bee token கணினியை விட்டு வெளியேறாது.", en: "Runs on your computer under your own Bee login, after the household agreement. Sends capped transcripts to the agents for processing and stores only those two lines in your account. The Bee token never leaves the machine." }, links: ["agentcore", "rules", "db"] },

  { id: "logs", layer: 5, name: { ta: "பதிவுகள்", en: "Logs" }, service: "Amazon CloudWatch", role: { ta: "பதில்களோ தனிப்பட்ட தரவோ இல்லாத பதிவுகள்.", en: "Logs without answers or personal data." }, links: [] },
  { id: "uptime", layer: 5, name: { ta: "இயக்க சோதனை", en: "Uptime check" }, service: "GitHub Actions", role: { ta: "/api/health-ஐ தினமும் இருமுறை அழைக்கிறது; இலவச திட்டம் backend-ஐ நிறுத்தாமல் இருக்க.", en: "Calls /api/health twice a day so the free plan never pauses the backend for inactivity." }, links: ["api"] },
];

export const STEPS: Text[] = [
  { ta: "பாட்டியின் வரியைக் கேட்கிறீர்கள் (குரல் + பெரிய எழுத்து).", en: "You hear Grandma's line (voice and large caption)." },
  { ta: "உங்கள் சொந்த வார்த்தைகளில் பதில் சொல்கிறீர்கள். Amazon Transcribe எழுத்தாக்குகிறது.", en: "You answer in your own words. Amazon Transcribe turns it into text." },
  { ta: "விதிகள், பிறகு AgentCore-இல் உள்ள பதில் பயிற்சியாளர் முகவர் (Amazon Nova), எந்த முறையைப் பயன்படுத்தினீர்கள் என்று சரிபார்க்கின்றன.", en: "Rules, then the Reply coach agent on AgentCore (Amazon Nova), check which technique you used." },
  { ta: "பயிற்றுநர் எழுதிய ஒரு அன்பான ஆலோசனை, மாதிரிப் பதில்.", en: "One kind tip written by a trainer, and a model reply." },
  { ta: "அதே சூழ்நிலை 1, 3, 7, 14, 30 நாட்களில் மீண்டும் வருகிறது.", en: "The same situation returns after 1, 3, 7, 14 and 30 days." },
];

export const CONTROLS: Text[] = [
  { ta: "மருத்துவ ஆலோசனை அல்ல; ஒவ்வொரு பக்கத்திலும் சொல்லப்படுகிறது.", en: "Not medical advice; stated on every page." },
  { ta: "AI வகைப்படுத்துகிறது; எல்லா வார்த்தைகளையும் மனிதர்கள் எழுதுகிறார்கள்.", en: "AI classifies; people write every word users read." },
  { ta: "உறுதியில்லாதபோது “உறுதியில்லை” என்று சொல்கிறது; ஒப்புதலுடன் பயிற்றுநர் பரிசீலிக்கிறார்.", en: "When unsure it says so; with consent a trainer reviews." },
  { ta: "குரல் ஒருபோதும் சேமிக்கப்படாது; வரம்பிடப்பட்ட Bee உரையாடல்கள் Amazon Bedrock / AgentCore-இல் செயலாக்கப்படும், ஆனால் சேமிக்கப்படாது — குறிப்புகளும் இரண்டு வரிகளும் மட்டும்.", en: "Audio never stored; capped Bee transcripts are processed in Amazon Bedrock / AgentCore, never stored — only notes and two lines are kept." },
  { ta: "நலன் சோதனை யாருடனும் பகிரப்படாது.", en: "Wellbeing check-ins are never shared." },
  { ta: "குழு எண்கள் குறைந்தது 3 பேர் ஒப்புக்கொண்ட பிறகே; ஒப்புதலைத் திரும்பப் பெற்றால் உடனே மறையும்.", en: "Group numbers only with at least 3 consenting members; revoking hides data at once." },
  { ta: "தரவு AWS மும்பையில்; “என் கணக்கை நீக்கு” எல்லாவற்றையும் நீக்குகிறது.", en: "Data in AWS Mumbai; “Delete my account” removes everything." },
  { ta: "குறைந்த அனுமதி IAM பங்குகள்: செயலிக்கு பதிவுகள், AgentCore அழைப்பு, Transcribe மட்டும்; முகவர்களுக்கு Nova மட்டும்.", en: "Least-privilege IAM roles: the app may only log, invoke the Anbu runtime and use Transcribe; the agents may only call Nova." },
];
