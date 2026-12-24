const { test, expect } = require('@playwright/test');
const {
  API_BASE,
  uniqueName,
  createAnswer,
  getAnswer,
  deleteAnswersByTitle,
  deleteStudyDetailsByTitle,
  openStudy,
} = require('./support');

test.describe('regression coverage', () => {
  let title;

  test.afterEach(async ({ request }) => {
    if (!title) return;
    await deleteAnswersByTitle(request, title);
    await deleteStudyDetailsByTitle(request, title);
  });

  test('creates a study detail from the /studies form', async ({ page, request }) => {
    title = uniqueName('StudyDetail');

    await page.goto('/studies');
    await page.fill('input[name=studytitle]', title);
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().endsWith('/study_details') && r.request().method() === 'POST'
      ),
      page.click('button.saveStudy'),
    ]);
    expect(response.status()).toBe(201);
    await expect(page).toHaveURL(/\/answers$/);

    const details = await (await request.get(`${API_BASE}/study_details`)).json();
    expect(details.find((d) => d.study_id === title)).toBeTruthy();
  });

  test('persists keywords entered in the wiki tab without corrupting them', async ({
    page,
    request,
  }) => {
    title = uniqueName('Topics');
    const id = await createAnswer(request, title);

    await openStudy(page, title);
    await page.fill('input[name=topics]', 'human,gmo');
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes(`/answers/${id}`) && r.request().method() === 'PUT'
      ),
      page.getByRole('button', { name: 'Save without submitting to Wiki' }).click(),
    ]);
    expect(response.status()).toBe(200);

    expect((await getAnswer(request, id)).topics).toEqual(['human', 'gmo']);
  });

  test('saves locally when no keywords have been entered', async ({ page, request }) => {
    title = uniqueName('NoKeywords');
    const id = await createAnswer(request, title);

    await openStudy(page, title);
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().includes(`/answers/${id}`) && r.request().method() === 'PUT'
      ),
      page.getByRole('button', { name: 'Save without submitting to Wiki' }).click(),
    ]);

    expect(response.status()).toBe(200);
    await expect(page.locator('.form-wiki')).toContainText('Successfully submitted!');
    expect((await getAnswer(request, id)).topics).toEqual([]);
  });

  test('persists checklist list payload through the checklists API', async ({ request }) => {
    const created = await request.post(`${API_BASE}/checklists`, {
      data: { checklist: { study_id: 'e2e-checklist', list: [{ label: 'item', checked: false }] } },
    });
    expect(created.status()).toBe(201);
    const checklist = await created.json();
    try {
      expect(checklist.list).toEqual([{ label: 'item', checked: false }]);

      const updated = await request.put(`${API_BASE}/checklists/${checklist.id}`, {
        data: { checklist: { list: [{ label: 'item', checked: true }] } },
      });
      expect(updated.status()).toBe(200);
      expect((await updated.json()).list).toEqual([{ label: 'item', checked: true }]);
    } finally {
      await request.delete(`${API_BASE}/checklists/${checklist.id}`);
    }
  });

  test('renders /user when there are no users', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.route(/\/users\/?$/, (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
    );

    await page.goto('/user');
    await page.waitForTimeout(800);

    expect(pageErrors).toEqual([]);
    await expect(page.locator('body')).toContainText('Add Study');
  });
});
