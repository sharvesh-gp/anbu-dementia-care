# Recording the Tamil voices

Amazon Polly has no Tamil voice, so Anbu's Tamil audio is recorded by people. Each scenario needs two clips:

| File | Who speaks | What |
|---|---|---|
| `public/audio/<slug>/ta-person.mp3` | An older voice (ideally 60+) playing the person with dementia | the `personLine.ta` text |
| `public/audio/<slug>/ta-model.mp3` | A calm caregiver voice | the `modelReply.ta` text |

The 10 slugs and lines are in `src/content/scenarios.ts`.

## How to record (phone is fine)
1. Quiet room, phone 20 cm from the mouth, airplane mode on.
2. Speak slowly and kindly. The person's voice should sound confused or worried, **never comic**.
3. Leave half a second of silence at the start and end.
4. Export as MP3, mono, 44.1 or 48 kHz. One file per line, named exactly as above.

## Consent
Each voice volunteer signs a short release (name, date, "I allow Anbu to use my recorded voice in the app and in its demo video; I can ask for removal at any time"). Keep it with the project records, not in the repository.

## After recording
```bash
cp ~/Downloads/asks-for-appa-ta-person.mp3 public/audio/asks-for-appa/ta-person.mp3
npx tsx scripts/render-audio.ts --manifest-only
```
The app picks up the new files on the next deploy; Tamil captions are always shown as well.
