"use client";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "../providers";
import { CONTROLS, LAYERS, NODES, STEPS, type NodeId } from "@/content/architecture";

const L = {
  kicker: { ta: "எப்படி வேலை செய்கிறது", en: "How it works" },
  title: { ta: "தெரிந்ததைச் செய்வது கடினம். பயிற்சி அதை எளிதாக்கும்.", en: "Knowing what to say is easy. Saying it in the moment is not." },
  lead: {
    ta: "டிமென்ஷியா பராமரிப்பாளர்களுக்குச் சரியான முறைகள் தெரியும்: உணர்வை ஏற்றுக்கொள், வாதிடாதே, மெதுவாகக் கவனத்தை மாற்று. ஆனால் களைப்பான மாலையில், பாட்டி வாசலில் அழும்போது, அவை மறந்துவிடும். அன்பு அந்தத் தருணங்களை முன்பே பயிற்சி செய்ய வைக்கிறது.",
    en: "Caregivers already know the right techniques: acknowledge the feeling, don't argue, gently redirect. On a tired evening, with Grandma upset at the door, they slip away. Anbu lets you rehearse those moments before they happen.",
  },
  stats: [
    { n: "8.8M", l: { ta: "டிமென்ஷியாவுடன் வாழும் இந்தியர்கள் (60+)", en: "Indians aged 60+ living with dementia" } },
    { n: "16.9M", l: { ta: "2036-ல் எதிர்பார்ப்பு", en: "projected by 2036" } },
    { n: "100%", l: { ta: "தீங்கான பதில்கள் பிடிக்கப்பட்டன (60 பதில் சோதனை)", en: "harmful replies caught (60-reply eval)" } },
    { n: "₹0.35", l: { ta: "ஒரு பயிற்சிக்கு மதிப்பிடப்பட்ட செலவு", en: "estimated cost per practice" } },
  ],
  stepsTitle: { ta: "ஒரு பயிற்சி, ஐந்து படிகள்", en: "One practice, five steps" },
  archTitle: { ta: "முன்மொழியப்பட்ட AWS கட்டமைப்பு", en: "Architecture on AWS" },
  archHint: { ta: "ஒரு சேவையைத் தொடுங்கள் — அது என்ன செய்கிறது, எவற்றுடன் இணைகிறது என்று தெரியும்.", en: "Tap a service to see what it does and what it connects to." },
  connects: { ta: "இணைகிறது", en: "Connects to" },
  beeTitle: { ta: "Bee உடன்: உங்கள் உண்மையான நாள் பயிற்சியாகிறது", en: "With Bee: your real day becomes practice" },
  beeSteps: [
    { ta: "நீங்கள் Bee அணிந்து, வழக்கம்போல் பாட்டியுடன் பேசுகிறீர்கள்.", en: "You wear Bee and talk with Grandma as usual." },
    { ta: "Bee அதை Bee Private Compute-இல் எழுத்தாக்குகிறது.", en: "Bee transcribes it in Bee Private Compute." },
    { ta: "உங்கள் கணினியில் உள்ள இணைப்பி, உங்கள் Bee உள்நுழைவில், பொருந்தும் தருணங்களை Amazon Nova மூலம் கண்டுபிடிக்கிறது.", en: "The connector on your computer, under your Bee login, finds matching moments with Amazon Nova." },
    { ta: "பாட்டி சொன்னது, நீங்கள் சொன்னது — அந்த இரண்டு வரிகள் மட்டும் உங்கள் கணக்கில், மதிப்பீட்டுடன்.", en: "Only two lines — what Grandma said, what you said — reach your account, with a grade." },
    { ta: "“இதைப் பயிற்சி செய்” — அதே சூழ்நிலை உங்கள் பயிற்சியாகிறது.", en: "“Practise this one” — that situation becomes your practice." },
  ],
  controlsTitle: { ta: "பாதுகாப்பு, தனியுரிமை, நம்பகத்தன்மை", en: "Safety, privacy and trust" },
  evalTitle: { ta: "மாடல் தேர்வு: அளந்து, ஊகிக்காமல்", en: "Choosing the model: measured, not guessed" },
  evalNote: {
    ta: "60 தமிழ் + ஆங்கிலப் பதில்கள், ஒருவரால் குறியிடப்பட்டவை. NGO பயிற்றுநர் குறியீடுகளுடன் மீண்டும் அளக்கப்படும்.",
    en: "60 Tamil and English replies labelled by one person. To be re-measured with NGO-trainer labels.",
  },
  disclaimer: {
    ta: "அன்பு ஒரு சுயாதீனத் திட்டம்; AWS, Amazon, Bee, WHO அல்லது எந்த NGO-வுடனும் தொடர்புடையதல்ல. மருத்துவ ஆலோசனை அல்ல.",
    en: "Anbu is an independent project, not affiliated with or endorsed by AWS, Amazon, Bee, WHO or any NGO. Not medical advice.",
  },
  start: { ta: "பயிற்சியைத் தொடங்குங்கள்", en: "Start practising" },
};

const EVAL = [
  ["Nova Micro", "65%", "56%", "33%"],
  ["Nova Lite", "82%", "78%", "67%"],
  ["Nova Pro", "92%", "89%", "86%"],
  ["Nova 2 Lite (direct)", "92%", "96%", "95%"],
  ["Nova 2 Lite, Reply coach agent ✓", "98%", "100%", "100%"],
];

export default function HowItWorks() {
  const { lang, pick } = useApp();
  const [sel, setSel] = useState<NodeId>("agentcore");
  const node = NODES.find((n) => n.id === sel)!;
  const related = new Set<NodeId>([...node.links, ...NODES.filter((n) => n.links.includes(sel)).map((n) => n.id)]);

  return (
    <div className="space-y-10 py-4">
      <section className="space-y-4">
        <p className="text-sm font-bold uppercase tracking-widest text-clay">{pick(L.kicker)}</p>
        <h1 className="text-3xl font-bold leading-snug">{pick(L.title)}</h1>
        <p className="text-lg">{pick(L.lead)}</p>
        <div className="grid grid-cols-2 gap-3">
          {L.stats.map((s) => (
            <div key={s.n} className="card text-center">
              <p className="text-3xl font-bold text-clay">{s.n}</p>
              <p className="text-sm text-muted">{pick(s.l)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{pick(L.stepsTitle)}</h2>
        <ol className="space-y-2">
          {STEPS.map((s, i) => (
            <li key={i} className="card flex gap-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-honey-400 font-bold text-on-honey">{i + 1}</span>
              <span>{pick(s)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="architecture" className="space-y-3">
        <h2 className="text-2xl font-bold">{pick(L.archTitle)}</h2>
        <p className="text-muted">{pick(L.archHint)}</p>
        <div className="space-y-3 honeycomb rounded-3xl border border-line bg-night-950/70 p-4">
          {LAYERS.map((layer, li) => (
            <div key={li}>
              <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-honey-400">{pick(layer)}</p>
              <div className="flex flex-wrap gap-2">
                {NODES.filter((n) => n.layer === li).map((n) => {
                  const isSel = n.id === sel;
                  const isRel = related.has(n.id);
                  return (
                    <button
                      key={n.id}
                      onClick={() => setSel(n.id)}
                      onMouseEnter={() => setSel(n.id)}
                      aria-pressed={isSel}
                      className={`rounded-2xl border px-3 py-2 text-left text-sm transition-colors ${
                        isSel ? "border-sun bg-sun" : isRel ? "border-sun bg-white/15" : "border-white/20 bg-white/5"
                      }`}
                    >
                      <span className={`block font-semibold ${isSel ? "text-on-honey" : "text-ink"}`}>{pick(n.name)}</span>
                      {n.service && <span className={`block text-xs ${isSel ? "text-on-honey/80" : "text-muted"}`}>{n.service}</span>}
                    </button>
                  );
                })}
              </div>
              {node.layer === li && (
                <div className="mt-2 glass rounded-2xl border-honey-400/40 p-4 text-ink" aria-live="polite">
                  <p className="text-lg font-bold">{pick(node.name)}</p>
                  {node.service && <p className="text-sm text-clay">{node.service}</p>}
                  <p className="mt-1">{pick(node.role)}</p>
                  {related.size > 0 && (
                    <p className="mt-2 text-sm text-muted">
                      {pick(L.connects)}: {[...related].map((id) => pick(NODES.find((n) => n.id === id)!.name)).join(" · ")}
                    </p>
                  )}
                </div>
              )}
              {li < LAYERS.length - 1 && <p aria-hidden className="mt-1 text-center text-white/30">↓</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">🐝 {pick(L.beeTitle)}</h2>
        <ol className="space-y-2">
          {L.beeSteps.map((s, i) => (
            <li key={i} className="card flex gap-4 bg-sun-soft">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-honey-400 font-bold text-on-honey">{i + 1}</span>
              <span>{pick(s)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{pick(L.controlsTitle)}</h2>
        <ul className="grid gap-2">
          {CONTROLS.map((c, i) => (
            <li key={i} className="card flex gap-3"><span aria-hidden className="text-leaf">✓</span><span>{pick(c)}</span></li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">{pick(L.evalTitle)}</h2>
        <div className="card overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-sm text-muted">
                <th className="py-1">Amazon Nova</th>
                <th>{lang === "ta" ? "மொத்தம்" : "Overall"}</th>
                <th>{lang === "ta" ? "தமிழ்" : "Tamil"}</th>
                <th>{lang === "ta" ? "தீங்கு பிடிப்பு" : "Harmful caught"}</th>
              </tr>
            </thead>
            <tbody>
              {EVAL.map((r) => (
                <tr key={r[0]} className={r[0].includes("✓") ? "font-bold text-leaf" : ""}>
                  {r.map((c, i) => <td key={i} className="py-1">{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-sm text-muted">{pick(L.evalNote)}</p>
        </div>
      </section>

      <Link href="/" className="btn-primary w-full text-lg">{pick(L.start)}</Link>
      <p className="text-center text-sm text-muted">{pick(L.disclaimer)}</p>
    </div>
  );
}
