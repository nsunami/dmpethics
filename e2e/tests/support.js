const { expect } = require('@playwright/test');

const API_BASE = process.env.API_URL || 'http://localhost:3000';

function uniqueName(prefix) {
  return `E2E ${prefix} ${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function sampleQuestionnaire() {
  return {
    questiondata: {
      label: 'root',
      comment: '',
      children: [
        {
          id: 'A',
          label: 'Are human participants involved?',
          category: 'A',
          keyword: 'human',
          checked: true,
          comment: 'Informed consent is required',
          requirements: [
            { id: 'req-1', reqlabel: 'Consent form', checked: false },
            { id: 'req-2', reqlabel: 'Patient information sheet', checked: false },
          ],
          children: [],
        },
      ],
    },
  };
}

async function createAnswer(request, study, data = sampleQuestionnaire()) {
  const response = await request.post(`${API_BASE}/answers`, {
    data: { answer: { study, data: JSON.stringify(data) } },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).id;
}

async function getAnswer(request, id) {
  const response = await request.get(`${API_BASE}/answers/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()).study;
}

async function deleteAnswersByTitle(request, title) {
  const response = await request.get(`${API_BASE}/answers`);
  if (!response.ok()) return;
  for (const answer of await response.json()) {
    if (answer.study === title) {
      await request.delete(`${API_BASE}/answers/${answer.id}`);
    }
  }
}

async function deleteStudyDetailsByTitle(request, title) {
  const response = await request.get(`${API_BASE}/study_details`);
  if (!response.ok()) return;
  for (const detail of await response.json()) {
    if (detail.study_id === title) {
      await request.delete(`${API_BASE}/study_details/${detail.id}`);
    }
  }
}

async function openStudy(page, title) {
  await page.goto('/answers');
  const link = page.locator('.study-header a', { hasText: title });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.locator('.tabs')).toBeVisible();
}

async function stubSmwApi(page) {
  await page.route(/\/smwapi(\/|$)/, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ status: 200, message: 'Success' }),
    })
  );
}

module.exports = {
  API_BASE,
  uniqueName,
  sampleQuestionnaire,
  createAnswer,
  getAnswer,
  deleteAnswersByTitle,
  deleteStudyDetailsByTitle,
  openStudy,
  stubSmwApi,
};
