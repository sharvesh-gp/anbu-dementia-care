"use client";
import { useApp } from "../providers";

const BODY = {
  ta: [
    ["அன்பு என்றால் என்ன?", "டிமென்ஷியா உள்ளவரைப் பராமரிக்கும் குடும்பத்தினருக்கான இலவசப் பயிற்சிக் கருவி. கடினமான தருணங்களில் என்ன சொல்வது என்று சத்தமாகப் பேசிப் பயிற்சி செய்யலாம்."],
    ["ஆலோசனைகளை யார் எழுதுகிறார்கள்?", "எல்லா ஆலோசனைகளும் மனிதர்களால் எழுதப்பட்டவை; பயிற்றுநர் பரிசீலனைக்குப் பின் வெளியிடப்படும். Amazon Nova செயற்கை நுண்ணறிவு, உங்கள் பதிலில் எந்த முறை பயன்பட்டது என்பதை மட்டுமே சரிபார்க்கும். உறுதியில்லாதபோது அதைச் சொல்லும்."],
    ["தனியுரிமை", "தரவு AWS மும்பை (இந்தியா) பகுதியில். குரல் ஒருபோதும் சேமிக்கப்படாது; Amazon Transcribe நேரடியாக எழுத்தாக மாற்றுகிறது. பதிலை மதிப்பிட Amazon Bedrock அதை வேறு AWS பகுதியில் செயலாக்கலாம், சேமிக்காது. உங்கள் நலன் சோதனை யாருடனும் பகிரப்படாது. குழுவுடன் பகிர்வது நீங்கள் அனுமதித்தால் மட்டும், மொத்த எண்களாக மட்டும். அமைப்புகளில் அனைத்தையும் நீக்கலாம்."],
    ["இது மருத்துவ ஆலோசனை அல்ல", "நோய் கண்டறிதல், மருந்து, சிகிச்சை பற்றிய ஆலோசனைகள் இல்லை. உங்கள் மருத்துவரைக் கலந்தாலோசியுங்கள்."],
    ["அடிப்படை", "நபர் மைய டிமென்ஷியா பராமரிப்பு முறைகள் (WHO iSupport கற்பிக்கும் கொள்கைகள் போன்றவை). அன்பு WHO-வுடன் தொடர்புடையது அல்ல."],
  ],
  en: [
    ["What is Anbu?", "A free practice tool for families caring for someone with dementia. Rehearse, out loud, what to say in the hard moments."],
    ["Who writes the advice?", "Every piece of advice is written by people and published after trainer review. Amazon Nova AI only checks which technique your reply used, and says so when it is unsure."],
    ["Privacy", "Data is stored in AWS Mumbai (India). Audio is never stored; Amazon Transcribe turns it straight into text. To grade an answer, Amazon Bedrock may process it in another AWS Region without storing it. Your wellbeing check is never shared. A group sees your progress only if you allow it, and only as totals. You can delete everything in Settings."],
    ["Not medical advice", "No diagnosis, medicine or treatment advice. Please talk to your doctor."],
    ["Based on", "Person-centred dementia care principles (such as those taught in WHO iSupport). Anbu is not affiliated with WHO."],
  ],
};

export default function About() {
  const { lang } = useApp();
  return (
    <div className="space-y-4">
      {BODY[lang].map(([h, p]) => (
        <section key={h} className="card">
          <h2 className="text-xl font-semibold">{h}</h2>
          <p className="mt-1">{p}</p>
        </section>
      ))}
    </div>
  );
}
