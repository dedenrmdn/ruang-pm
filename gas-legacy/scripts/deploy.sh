#!/usr/bin/env bash
set -euo pipefail

DESC="${1:-RUANG PM update $(date '+%Y-%m-%d %H:%M')}"
DEPLOYMENT_ID=$(node -e "console.log(require('./.clasp-deploy.json').deploymentId)")

echo "1/3 Menjalankan pengujian otomatis lokal..."
node tests/runTests.js

echo "2/3 Mengunggah seluruh file src/ ke Google Apps Script..."
npx --yes @google/clasp push --force

echo "3/3 Memperbarui Web App deployment ($DEPLOYMENT_ID)..."
npx --yes @google/clasp deploy -i "$DEPLOYMENT_ID" -d "$DESC"

echo ""
echo "Selesai! URL Web App tetap sama:"
node -e "console.log(require('./.clasp-deploy.json').webAppUrl)"
