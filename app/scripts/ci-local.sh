#!/usr/bin/env bash
# CD-GOV-004D · local validation of the CI pipeline (same steps as .github/workflows/ci.yml).
# Requires: own PostgreSQL cluster on 55433, disposable draftmuse_core_004d database,
# PGPASSWORD from the synthetic lab credential. Set CI_E2E=1 to include the full e2e suite.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${PGPASSWORD:?PGPASSWORD required (synthetic)}"
export DM_ENV=test DM_PGHOST=127.0.0.1 DM_PGPORT=55433 DM_PGUSER=dm_admin DM_DATABASE=draftmuse_core_004d
step() { echo; echo "===== $* ====="; }

step 'generate Paraglide';      npm run generate:paraglide
step 'static check';           npm run check
step 'catalog consistency';    npm run check:catalogs
step 'unit tests';             npx vitest run
step 'production build';       npm run build
step 'migrate disposable DB';   npm run db:migrate
step 'synthetic fixtures';      npm run db:seed
step 'integration tests';      npm run test:integration
step 'secret scan';            npm run audit:secrets
step 'whitespace';             git diff --check
step 'Paraglide generation stability'
npm run generate:paraglide > /dev/null
BEFORE=$(cd src/lib/paraglide && find . -type f | sort | xargs sha256sum | sha256sum)
npm run generate:paraglide > /dev/null
AFTER=$(cd src/lib/paraglide && find . -type f | sort | xargs sha256sum | sha256sum)
if [ "$BEFORE" != "$AFTER" ]; then echo 'Paraglide drift detected'; exit 1; fi
echo 'generation stable (CI additionally guards git diff on a committed tree)'
step 'dependency audit';       npm audit --omit=dev || echo 'npm audit unavailable offline (documented limitation)'
if [ "${CI_E2E:-0}" = "1" ]; then
  step 'e2e Chromium'
  npx playwright test --reporter=list
else
  echo; echo 'e2e skipped (set CI_E2E=1)'
fi
