# Anbu: rehearsing the hardest sentences in dementia care, in Tamil, on the new AWS Amplify

*Draft for AWS Builder Center. Replace [brackets] with pilot results before publishing. Category: #social-good.*

## Overview
Anbu (அன்பு, "kindness") is a free web app where family caregivers of people with dementia practise, out loud, what to say in the moments that break them: a mother asking at the door every evening for her husband, a father accusing you of stealing, a refusal to bathe, an attempt to leave the house at 2 am. The caregiver hears the situation in Tamil or English, answers by voice, and gets one kind, specific correction written by dementia trainers. The same scenario comes back on a spaced schedule until the right answer is automatic. Families share what works in a care circle, and NGOs that train caregivers see consented, anonymous progress.

## Why it matters
About 7.4% of Indians aged 60 and over, roughly 8.8 million people, live with dementia, projected to reach 16.9 million by 2036 (LASI-DAD). Most care happens at home, by untrained family members, mostly women. The WHO's iSupport programme, adapted and tested in India, teaches the right techniques: acknowledge the feeling, don't argue, redirect gently. But knowing the technique is not the same as using it when you are exhausted and your mother is crying at the door. Nothing let a Tamil-speaking caregiver rehearse those moments, privately, at 11 pm, with feedback she can trust. Anbu is that rehearsal.

## How I built it
- **AWS Amplify Gen 3** hosts the Next.js app in Mumbai on the free Basic plan and provides sign-in, PostgreSQL and the Data API. Row-level security *is* the privacy model: a caregiver's attempts are hers; siblings see only circle notes; NGO trainers see only aggregates of members who opted in, with a minimum group size of three; wellbeing check-ins are never visible to anyone else. 34 automated end-to-end checks prove each boundary as real users through the API.
- **Amazon Transcribe** streaming turns spoken Tamil (`ta-IN`) and Indian English into text directly from the browser, through a five-minute presigned URL. Audio never touches my server and is never stored.
- **Amazon Nova** grades answers, but it never writes a word the user reads. A rule layer first catches clearly harmful phrasing in Tamil and English. Nova then returns only rubric codes and a confidence through a forced tool call, validated with Zod. Every sentence of feedback comes from reviewed scenario content.
- **Amazon Polly** (neural voice Kajal) pre-renders the English scenario audio once into static files on Amplify's CDN. Polly has no Tamil voice, so Tamil clips are recorded by volunteers.
- Everything except four API routes is a static page, which keeps server compute within the free plan.

## The "aha" moment
My first instinct was to let the model write the feedback. I tested three Nova models on a reply that argues and tests her memory ("I've told you ten times, don't you remember?"). They mostly classified it correctly, but the Tamil they wrote was awkward or ungrammatical. That changed the design: **Nova classifies, people write the words.** The second surprise came from evaluation. Out of 60 labelled replies, the first run scored 78–83%; most misses were good replies marked "nearly" because the model didn't tag "didn't argue". A one-line rule ("no arguing code means NO_ARGUE") and short, reviewed per-scenario notes raised Nova 2 Lite to 93%, 100% on Tamil, and it caught every harmful reply.

## A tip that helped
Install the Amplify skill into your coding agent (`aws agent-toolkit add-skill --skill-name aws-amplify`) before writing code. Its notes on grants and RLS ("a new table has no grants; RLS on, no policy means an empty list, not an error") saved hours, and its "role first" pattern let me give the app a least-privilege IAM role for Transcribe instead of PowerUserAccess.

## What I learned and would do differently
- Measure before choosing a model. The smallest Nova model scored 37% on Tamil; the right model depended on the language, not on size.
- Make "I'm not sure" a first-class answer. An app for stressed caregivers must never confidently mark a harmful reply as good.
- Next time I would recruit Tamil voice volunteers and an NGO reviewer in week one, not week three.

## Results
[Pilot with N caregivers through ORGANISATION, 2 weeks: before → after situation check X → Y out of 6; confidence X → Y out of 25; Z practice attempts; trainer agreement with AI verdicts W%.]

## What it costs to run
- Amplify Basic plan: $0 (hosting, database, sign-in, CDN, firewall).
- Amazon Nova 2 Lite: $0.30 per million input tokens, $2.50 per million output; about $0.0004 per spoken answer.
- Amazon Transcribe streaming: about $0.006 per 15-second answer; the largest cost.
- Amazon Polly: under $0.05 once, for all English audio.
- For 200 caregivers practising 15 times a month: **about $13 per month, roughly $0.004 per practice.**
