const { test, expect } = require('@playwright/test');
const { API_BASE, uniqueName, deleteAnswersByTitle } = require('./support');

test.describe('questionnaire', () => {
  let title;

  test.afterEach(async ({ request }) => {
    if (title) await deleteAnswersByTitle(request, title);
  });

  test('submits a new study and lists it under Studies', async ({ page, request }) => {
    title = uniqueName('Questionnaire');

    await page.goto('/questionnaire');
    await page.fill('input[name=studytitle]', title);

    await page.getByLabel('Are human participants involved?').check();
    await expect(page.getByLabel('Are minors involved?')).toBeVisible();
    await page.getByLabel('Are minors involved?').check();

    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().startsWith(`${API_BASE}/answers`) && r.request().method() === 'POST'
      ),
      page.click('button.submitQuestionnaire'),
    ]);
    expect(response.status()).toBe(201);

    await expect(page).toHaveURL(/\/answers$/);
    await expect(page.locator('.study-header a', { hasText: title })).toBeVisible();

    const listResponse = await request.get(`${API_BASE}/answers`);
    expect(listResponse.status()).toBe(200);
    const saved = (await listResponse.json()).find((a) => a.study === title);
    expect(saved).toBeTruthy();

    const parsed = JSON.parse(saved.data);
    expect(parsed.questiondata.label).toBe('root');
    expect(parsed.questiondata.children[0].checked).toBe(true);

    await page.locator('.study-header a', { hasText: title }).click();
    await expect(page.locator('.tabs')).toBeVisible();
  });
});
