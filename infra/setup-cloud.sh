#!/usr/bin/env bash
# Creates Anbu in your AWS account with least-privilege environment roles ("role first"):
# the app runs with ONLY the permissions below, never the PowerUserAccess role Amplify would
# otherwise create. Run once, after reading this file.
#
#   (cd anbuagents && agentcore deploy)          # first: the Strands agents on AgentCore Runtime
#   AWS_PROFILE=default ANBU_AGENTCORE_RUNTIME_ARN=<arn from agentcore status> ./infra/setup-cloud.sh
#
# What it creates (billable items: Transcribe and Bedrock per use; Amplify Basic plan is free):
#   - IAM roles anbu-preview-amplify and anbu-production-amplify (trusted only by this app's env)
#   - Amplify Gen 3 app "anbu" in ap-south-1 (Mumbai), role-permissions-mode full on those roles
#   - Environment variables: BEDROCK_REGION, AI_MODEL_ID, TRANSCRIBE_REGION, ANBU_AGENTCORE_RUNTIME_ARN
#   The app role may invoke only that one AgentCore runtime (if any) and the Nova 2 Lite model.
set -euo pipefail
export PAGER=cat

APP=anbu
REGION=ap-south-1
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
MODEL_ID=${AI_MODEL_ID:-global.amazon.nova-2-lite-v1:0}
ENVS=${ANBU_ENVS:-"preview production"}       # e.g. ANBU_ENVS=preview to touch preview only
RUNTIME_ARN=${ANBU_AGENTCORE_RUNTIME_ARN:-}   # optional: without it the app calls Amazon Nova directly
RUNTIME_ID=${RUNTIME_ARN##*/}
RUNTIME_ID=${RUNTIME_ID:-not-deployed-yet}
here=$(cd "$(dirname "$0")" && pwd)
cd "$here/.."   # relative file:// paths below, so the AWS CLI works the same in Git Bash on Windows
tmp=.setup-tmp
mkdir -p "$tmp"

render() { sed -e "s/<account>/$ACCOUNT/g" -e "s/<region>/$REGION/g" -e "s/<app>/$APP/g" -e "s/<env>/$2/g" -e "s/<anbu-runtime-id>/$RUNTIME_ID/g" "$here/$1"; }

for ENV in $ENVS; do
  role="$APP-$ENV-amplify"
  render trust.json "$ENV" > "$tmp/trust-$ENV.json"
  render permissions.json "$ENV" > "$tmp/perms-$ENV.json"
  if aws iam get-role --role-name "$role" >/dev/null 2>&1; then
    aws iam update-assume-role-policy --role-name "$role" --policy-document "file://$tmp/trust-$ENV.json"
  else
    aws iam create-role --role-name "$role" --assume-role-policy-document "file://$tmp/trust-$ENV.json" \
      --description "Anbu $ENV runtime (least privilege)" --max-session-duration 3600 >/dev/null
  fi
  aws iam put-role-policy --role-name "$role" --policy-name anbu-runtime --policy-document "file://$tmp/perms-$ENV.json"
  echo "role ready: $role"
done

if ! grep -q '"appArn"\|"app_id"\|"arn"' amplify.jsonc 2>/dev/null && ! aws amplifygen3 app get --app "$APP" --region "$REGION" >/dev/null 2>&1; then
  aws amplifygen3 create --name "$APP" --region "$REGION" --role-permissions-mode full
fi
for ENV in $ENVS; do
  aws amplifygen3 env edit --env "$ENV" --region "$REGION" --role-arn "arn:aws:iam::$ACCOUNT:role/$APP-$ENV-amplify"
  aws amplifygen3 var set BEDROCK_REGION "$REGION" -e "$ENV" --region "$REGION"
  aws amplifygen3 var set TRANSCRIBE_REGION "$REGION" -e "$ENV" --region "$REGION"
  aws amplifygen3 var set AI_MODEL_ID "$MODEL_ID" -e "$ENV" --region "$REGION"
  [ -n "$RUNTIME_ARN" ] && aws amplifygen3 var set ANBU_AGENTCORE_RUNTIME_ARN "$RUNTIME_ARN" -e "$ENV" --region "$REGION"
done
rm -rf "$tmp"
echo "Done. Next: aws amplifygen3 deploy   (preview)"
