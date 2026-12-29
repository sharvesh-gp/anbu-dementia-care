# What Anbu costs to run

Status: DRAFT, written 29 Dec 2026 from AWS billing data for Anbu's own services, 1 to 28 Dec 2026. The production site went live on 27 Dec, and Cost Explorer lags by up to a day, so the live-site numbers are not in yet. Refresh the **Measured** table in early January before it goes into the submission article.

Region: Asia Pacific (Mumbai), `ap-south-1`. Amplify plan: Basic (the free tier the hackathon asks for).

## Measured so far (build and test phase, gross charges before any credits)

All of December, so it includes ~25 days of development, evals and test runs, not live traffic.

| Service | What it did | Cost |
|---|---|---|
| Amazon Bedrock, Nova 2 Lite | grading, finding moments, writing notes, answering questions. 564K input tokens, 30.5K output tokens | $0.288 |
| Amazon Polly (neural) | spoken answers and the demo voices. 5,539 characters | $0.090 |
| Amazon Transcribe | speech to text for practice replies | $0.047 |
| **Anbu total, AI services** | | **about $0.43** |

Observed unit prices (from the bill): Nova 2 Lite about $0.35 per million input tokens and $2.95 per million output tokens (global cross-Region profile); Polly neural about $16 per million characters.

Not yet measured: the **Amplify Gen 3** hosting and database for the two deployed environments (preview, production). They went up on 27 Dec and had not reached Cost Explorer when this was written. Fill this row in from Cost Explorer once it appears (filter: Service = AWS Amplify, Region = ap-south-1).

A budget named `anbu-mumbai-monthly` watches Bedrock, Polly, Transcribe and Amplify in Mumbai: $5 a month, alerts at 50%, 80% and 100% of actual spend and at 100% of forecast.

## Worst case per user per day (the quota limits in the code)

Every API route needs sign-in and is capped per user per day. If one user used every limit in one day:

| Action | Daily cap | Assumed cost per use | Worst case |
|---|---|---|---|
| Grade a reply (Nova) | 60 | about $0.0014 (assumes ~1,500 input and 300 output tokens) | $0.08 |
| Ask Anbu (Nova) | 80 | about $0.0016 (assumes ~2,000 input and 300 output tokens) | $0.13 |
| Speak an answer (Polly neural) | 160 | about $0.0032 (assumes ~200 characters) | $0.51 |
| Transcribe a reply | 60 | about $0.008 (assumes ~20 seconds at about $0.024 per minute) | $0.48 |
| Sample day (Nova, 3 conversations) | 3 | about $0.01 | $0.03 |
| **One maxed-out user, one day** | | | **about $1.2** |

The token, character and audio-length figures are assumptions, not measurements, and the Transcribe rate is a list price to verify. A real judge trying the app uses perhaps 10 to 20 actions, which is about **$0.02**.

## Expected cost for the judging period

Judging runs 16 January to 12 February 2027 (4 weeks).

- **Realistic:** 100 visitors at about $0.02 each is about **$2** in AI charges, plus Amplify.
- **Fixed cost of leaving it up:** Amplify Basic plan hosting and the backend database. To be filled in from the measured Amplify row above.
- **Risk to watch:** sign-up needs no email verification, so someone could create many accounts, each with its own daily quota. The budget alarm is the early warning. A global daily cap across all users would be the next hardening step (not built).

## Credits

The figures above are usage at list price. AWS credits covered them, so the out-of-pocket cost was $0. Say this plainly in the article.

## For the submission article

The Rules require "the cost of running the application". Suggested wording once the numbers are final:

> Anbu cost about $X to build and test in December and should cost about $Y to keep live through judging. Almost all of it is Amazon Nova, Polly and Transcribe, billed per use, and every user is capped per day, so a spike is bounded. A $5 AWS Budget watches the Mumbai services.
