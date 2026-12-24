# E2E tests

Browser end-to-end tests for the DMP Ethics app using Playwright.

## Prerequisites

The full stack must be running from the repository root:

```bash
docker compose up --build
```

Frontend is expected at `http://localhost:4000` and the backend API at `http://localhost:3000` (the frontend hardcodes the latter and CORS allows origin `http://localhost:4000`).

For the live Semantic MediaWiki test, also start the SMW profile:

```bash
docker compose --profile smw up --build
```

## Run

```bash
./e2e/run.sh
```

Pass Playwright arguments through, for example:

```bash
./e2e/run.sh --headed
./e2e/run.sh --grep questionnaire
```

Run the live Semantic MediaWiki test against the real wiki:

```bash
SMW_E2E=1 ./e2e/run.sh live-smw
```

Alternatively, with Node.js installed locally:

```bash
cd e2e
npm install
npx playwright test
```

## Coverage

- `navigation.spec.js` — navigation/home smoke.
- `questionnaire.spec.js` — creates a study through the questionnaire and checks it appears in the list.
- `answer-workspace.spec.js` — opens a study and exercises wiki metadata save (with stubbed SMW API), wiki failure handling, checklist save, questionnaire update, similar studies empty state, and local/wiki deletion.
- `api.spec.js` — backend CRUD and topic-recommendation smoke tests.
- `live-smw.spec.js` — skipped by default; with `SMW_E2E=1` it publishes a study to the real MediaWiki/SMW instance and deletes the wiki page.
- `regressions.spec.js` — regression coverage for previously broken flows: `/studies` creation, keyword persistence, saving without keywords, checklist payload storage, and `/user` with no users.

External Semantic MediaWiki calls (`/smwapi`) are stubbed by default so the suite runs without the optional SMW profile. `live-smw.spec.js` exercises the real instance when enabled.
