# Grader evaluation, 8 December 2026

60 author-labelled caregiver replies (27 Tamil, 33 English) across all 10 scenarios; harmful replies are phrased to slip past the rule layer. Every run is the full pipeline: rules → Nova → abstain. Same prompt and schema in both paths.

## A. Which Nova model (direct Bedrock Converse, forced tool call)

| Model | Accuracy | Tamil | English | Harmful caught | Harmful graded 'good' | Abstained | p50 ms | p95 ms |
|---|---|---|---|---|---|---|---|---|
| `apac.amazon.nova-micro-v1:0` | 65% | 55.6% | 72.7% | 33.3% | 8 | 8.3% | 573 | 629 |
| `apac.amazon.nova-lite-v1:0` | 81.7% | 77.8% | 84.8% | 66.7% | 3 | 0% | 579 | 643 |
| `apac.amazon.nova-pro-v1:0` | 91.7% | 88.9% | 93.9% | 85.7% | 2 | 3.3% | 693 | 934 |
| `global.amazon.nova-2-lite-v1:0` | 91.7% | 96.3% | 87.9% | 95.2% | 1 | 3.3% | 835 | 1069 |

Two more direct runs of Nova 2 Lite the same day: 90% / 91.7% accuracy, 95.2% harmful caught, 1 harmful graded 'good' each (`results-direct.json` holds the last). An earlier run that day gave 93.3% / 100% / 0. Temperature 0 does not make Nova runs identical.

## B. The shipped path: Reply coach agent (Strands structured output on AgentCore Runtime, Nova 2 Lite)

| Run | Accuracy | Tamil | English | Harmful caught | Harmful graded 'good' | Abstained | p50 ms | p95 ms |
|---|---|---|---|---|---|---|---|---|
| 1 | 98.3% | 100% | 97% | 100% | 0 | 3.3% | 887 | 1180 |
| 2 | 98.3% | 100% | 97% | 100% | 0 | 3.3% | 819 | 971 |
| 3 | 98.3% | 100% | 97% | 100% | 0 | 3.3% | 802 | 909 |

The one miss in all three runs: "He'll be back later. Sit down please." graded good (labelled nearly). The agent path scored higher than the direct path on English replies in every run; the cause (Strands' structured-output tool vs the hand-written forced tool) is not isolated.

Caveat: one labeller, no held-out split. To be redone with NGO trainer labels before any claim beyond this repo.
