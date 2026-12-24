#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

# Runs the Playwright suite inside the official Playwright image.
# The stack (docker compose up) must already be running and expose 3000/4000 on the host.
# --network host makes localhost:4000 and localhost:3000 reachable from the browser,
# matching the origin allowed by the backend CORS config (http://localhost:4000).
docker run --rm --network host \
  -v "$PWD:/work" \
  -w /work \
  -v dmpethics-e2e_node_modules:/work/node_modules \
  -e BASE_URL="${BASE_URL:-http://localhost:4000}" \
  -e API_URL="${API_URL:-http://localhost:3000}" \
  -e SMW_E2E="${SMW_E2E:-}" \
  -e SMW_PUBLIC_URL="${SMW_PUBLIC_URL:-http://localhost:8080/smw}" \
  mcr.microsoft.com/playwright:v1.49.1-noble \
  bash -lc 'npm install --no-audit --no-fund --no-package-lock && npx playwright test "$@"' -- "$@"
