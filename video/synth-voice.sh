#!/usr/bin/env bash
# Synthesises the voice-over lines in script.json with Amazon Polly (Kajal, neural, en-IN).
set -euo pipefail; cd "$(dirname "$0")"; mkdir -p vo; export PAGER=cat
python3 -c 'import json;[print(s["id"]+"\t"+s["vo"]) for s in json.load(open("script.json"))]' | while IFS=$'\t' read -r id text; do
  aws polly synthesize-speech --engine neural --voice-id Kajal --language-code en-IN --output-format mp3 --sample-rate 24000 \
    --text "$text" "vo/$id.mp3" --region ap-south-1 >/dev/null
done
