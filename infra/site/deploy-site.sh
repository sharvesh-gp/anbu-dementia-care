#!/usr/bin/env bash
# Publishes the Anbu project website (hackathon/anbu/site) to a private S3 bucket behind
# Amazon CloudFront. Creates: one S3 bucket (retained on delete), one CloudFront distribution,
# an Origin Access Control and a response-headers policy. Billable: S3 storage (~20 MB) and
# CloudFront requests/transfer (free tier: 1 TB/month).
#
#   AWS_PROFILE=default [ANBU_LIVE_URL=https://main.<id>.amplifyapp.com] ./infra/site/deploy-site.sh
set -euo pipefail
export PAGER=cat
STACK=${STACK:-anbu-site}
REGION=${REGION:-ap-south-1}
here=$(cd "$(dirname "$0")" && pwd)
site="$here/../../site"

aws cloudformation deploy --stack-name "$STACK" --region "$REGION" --template-file "$here/site.yaml" --no-fail-on-empty-changeset
out() { aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
BUCKET=$(out BucketName); DIST=$(out DistributionId); URL=$(out SiteUrl)

if [ -n "${ANBU_LIVE_URL:-}" ]; then
  printf '// Written by deploy-site.sh\nwindow.ANBU_LIVE_URL = "%s";\n' "$ANBU_LIVE_URL" > "$site/config.js"
fi
aws s3 sync "$site" "s3://$BUCKET" --region "$REGION" --delete --exclude ".*" \
  --cache-control "public, max-age=300"
aws s3 cp "s3://$BUCKET/assets/anbu-demo.mp4" "s3://$BUCKET/assets/anbu-demo.mp4" --region "$REGION" \
  --content-type video/mp4 --cache-control "public, max-age=86400" --metadata-directive REPLACE >/dev/null
aws cloudfront create-invalidation --distribution-id "$DIST" --paths "/*" >/dev/null
echo "Site: $URL"
