# Demo video script (175 s, under the 3-minute limit)

Built by `video/build.py` into `site/assets/anbu-demo.mp4` (1920×1080, H.264/AAC, captions burned in; `video/anbu-demo.srt` for YouTube).
Voice: Amazon Polly Kajal (neural, en-IN). Tamil appears on screen. Real local app (Pixel emulation keyframes), synthetic demo family, labelled on screen.
Every app screen was produced live: questions and replies went through the four Strands agents on the local AgentCore dev server (Amazon Nova 2 Lite).

> **Note on this snapshot.** The rendered `site/assets/anbu-demo.mp4` has **not** been re-recorded. Its narration for 0:31–0:52 still says the earlier wording, "transcripts never leave the house." That is inaccurate: capped transcripts are sent to Amazon Bedrock / AgentCore for processing, and only the notes and two-line moments are stored. The corrected line is in the table below; matching the video would require re-running `video/build.py`.

| Time | Picture | Voice-over |
|---|---|---|
| 0:00–0:12 | `story`: story | Every evening at six, Grandma looks at the door and asks: where is Grandpa? A few minutes later: did Ravi call? Her family loves her. They are also very tired. |
| 0:12–0:21 | `number`: number | In India, eight point eight million people over sixty live with dementia. Most are cared for at home, by family, with no training. |
| 0:21–0:31 | `title`: title | This is Anbu. It means love, in Tamil. Grandma wears an Amazon Bee. Bee hears the day. Anbu remembers it for her. |
| 0:31–0:52 | `bee`: bee | On the family laptop, the Anbu connector reads Bee's transcripts under the family's own login, and only after the household agrees. Capped transcripts go to Amazon Bedrock for processing; the Note writer agent turns the day into short notes in Tamil and English. Code checks every day, time and food against what was really said. The OTP is never kept, and only the notes and two-line moments are stored — the transcript is never kept. |
| 0:52–1:03 | `ask-en`: demo_ask-en_ask-en-1, demo_ask-en_ask-en-2, demo_ask-en_ask-en-3 | Grandma asks: when is Ravi coming? The Memory answerer replies only from her notes, and shows when it was said. Amazon Polly can read it aloud. |
| 1:03–1:08 | `ask-ta`: demo_ask-ta_ask-ta-2, demo_ask-ta_ask-ta-3 | She can ask in Tamil too. Same notes, same checks. |
| 1:08–1:20 | `safety`: demo_ask-medicine_ask-medicine-3, demo_ask-unknown_ask-unknown-3 | Medicine, money and emergencies are never answered by AI. And when there is no note, Anbu does not guess. I don't remember that. Shall I call Meena? |
| 1:20–1:26 | `family`: demo_family_family-1, demo_family_family-2 | Ravi, in Chennai, sees a short day update. What she ate, who called, what is planned. |
| 1:26–1:34 | `bee-moment`: demo_bee_bee-2 | Bee also catches the hard moments, like: you stole my money. The Moment finder keeps just those two lines. |
| 1:34–1:43 | `practice-bad`: demo_practice-bad_practice-0, demo_practice-bad_practice-bad-1, demo_practice-bad_practice-bad-2 | Meena practises. Don't you remember? Rules catch that before any model, with a gentle: try again. |
| 1:43–1:51 | `practice-good`: demo_practice-good_practice-good-1, demo_practice-good_practice-good-2, demo_practice-good_practice-good-3 | Name the feeling, then redirect. Well done. Every tip is written by dementia trainers, not by AI. |
| 1:51–2:07 | `agents`: agents | Behind it are four Strands agents on Amazon Bedrock AgentCore Runtime. Moment finder, Reply coach, Note writer and Memory answerer. All run on Amazon Nova 2 Lite. Plain code picks the agent, and checks every answer. |
| 2:07–2:20 | `arch`: arch | The app runs on the new AWS Amplify Gen 3, in Mumbai. Hosting, sign in, and Postgres with row level security. The agents' role can call Amazon Nova only. |
| 2:20–2:29 | `trust`: trust | On sixty labelled replies, Nova 2 Lite caught every harmful one, and got every Tamil reply right. When it is unsure, it says so. |
| 2:29–2:36 | `close`: close | Anbu. So Grandma can ask again, and again, and always get a kind answer. |

## Rebuild

```bash
# 1. app + agents running locally
(cd anbuagents && agentcore dev --agent anbu)            # :8080
aws amplifygen3 local run                                # :3000 (.env.local has ANBU_AGENTCORE_URL)
python3 -m http.server 8766                              # from hackathon/anbu, serves slides
# 2. keyframes (mobile, DPR 3) and slides
playwright-cli -s=app open --mobile http://localhost:3000/   # sign in as the demo user once
playwright-cli -s=app run-code --filename=video/keyframes.js
playwright-cli -s=slides open about:blank && playwright-cli -s=slides run-code --filename=video/render-slides.js
# 3. voice-over (Polly) and video
./video/synth-voice.sh
python3 video/build.py
```
Voice lines live in `video/script.json`; `build.py` asserts the total stays under 180 s.
