const { test, expect } = require('@playwright/test');
const {
  API_BASE,
  uniqueName,
  createAnswer,
  getAnswer,
  deleteAnswersByTitle,
  openStudy,
  stubSmwApi,
} = require('./support');

test.describe('answer workspace', () => {
  let title;

  test.afterEach(async ({ request }) => {
    if (title) await deleteAnswersByTitle(request, title);
  });

  test('saves locally, updates the checklist and questionnaire, shows empty recommendations, and deletes locally', async ({
    page,
    request,
  }) => {
    title = uniqueName('Workspace');
    const id = await createAnswer(request, title);

    await openStudy(page, title);

    // Edit/Create Wiki page tab: "Save without submitting to Wiki"
    await page.fill('input[name=author]', 'E2E Author');
    await page.fill('input[name=applicationpid]', 'PID-123');
    await page.selectOption('select[name=status]', 'Approved');
    await page.fill('input[name=institution]', 'E2E University');
    await page.fill('input[name=country]', 'Testland');
    // Keywords must be filled: saving with the default [] currently throws in AnswerTree.
    await page.fill('input[name=topics]', 'human');
    await page.fill('textarea[name=studydesc]', 'Longitudinal E2E study');

    const [putResponse] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes(`/answers/${id}`) && r.request().method() === 'PUT'
      ),
      page.getByRole('button', { name: 'Save without submitting to Wiki' }).click(),
    ]);
    expect(putResponse.status()).toBe(200);
    await expect(page.locator('.form-wiki')).toContainText('Successfully submitted!');

    const updated = await getAnswer(request, id);
    expect(updated.authors).toBe('E2E Author');
    expect(updated.pid).toBe('PID-123');
    expect(updated.status).toBe('Approved');
    expect(updated.institutions).toBe('E2E University');
    expect(updated.country).toBe('Testland');
    expect(updated.description).toBe('Longitudinal E2E study');

    // Checklist tab
    await page.getByText('Checklist', { exact: true }).click();
    await page.locator('.form-wiki input[type=checkbox]').first().check();
    const [checklistResponse] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes(`/answers/${id}`) && r.request().method() === 'PUT'
      ),
      page.click('button.submitChecklist'),
    ]);
    expect(checklistResponse.status()).toBe(200);
    await expect(page.locator('.form-wiki')).toContainText('Successfully submitted!');
    const afterChecklist = await getAnswer(request, id);
    expect(JSON.parse(afterChecklist.data).questiondata.children[0].requirements[0].checked).toBe(
      true
    );

    // Update/Review Questionnaire tab
    await page.getByText('Update/Review Questionnaire', { exact: true }).click();
    await expect(page.locator('.form-wiki')).toContainText('Are human participants involved?');
    const [questionnaireResponse] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes(`/answers/${id}`) && r.request().method() === 'PUT'
      ),
      page.getByRole('button', { name: 'Update', exact: true }).click(),
    ]);
    expect(questionnaireResponse.status()).toBe(200);
    await expect(page.locator('.form-wiki')).toContainText('Successfully submitted!');

    // Similar Studies tab
    await page.getByText('Similar Studies', { exact: true }).click();
    await expect(page.locator('.form-wiki')).toContainText(
      "You either haven't added keywords yet, or there are no studies with similar topics."
    );

    // Delete study only here
    await page.getByText('Edit/Create Wiki page', { exact: true }).click();
    const [deleteResponse] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes(`/answers/${id}`) && r.request().method() === 'DELETE'
      ),
      page.getByRole('button', { name: 'Delete study only here' }).click(),
    ]);
    expect(deleteResponse.status()).toBe(204);
    await expect(page.locator('.study-header a', { hasText: title })).toHaveCount(0);
  });

  test('shows an error when the Semantic MediaWiki submission fails', async ({
    page,
    request,
  }) => {
    title = uniqueName('WikiFailure');
    const id = await createAnswer(request, title);
    await page.route(/\/smwapi(\/|$)/, (route) =>
      route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({ status: 502, message: 'Semantic MediaWiki request failed' }),
      })
    );

    await openStudy(page, title);
    await page.fill('input[name=topics]', 'human');
    await page.getByRole('button', { name: 'Save and submit to Wiki' }).click();

    await expect(page.locator('.form-wiki')).toContainText(
      'Error while submitting. Please reload the page and try again.'
    );
    await expect(
      page.getByRole('button', { name: 'Save and submit to Wiki' })
    ).toBeVisible();
    expect((await getAnswer(request, id)).authors).toBeNull();
  });

  test('submits to the wiki and deletes from wiki with a stubbed SMW API', async ({
    page,
    request,
  }) => {
    title = uniqueName('Wiki');
    const id = await createAnswer(request, title);
    await stubSmwApi(page);

    await openStudy(page, title);
    await page.fill('input[name=author]', 'Wiki Author');
    await page.fill('input[name=topics]', 'human');
    await page.fill('textarea[name=studydesc]', 'Submitted to wiki');

    const [smwPost, answerPut] = await Promise.all([
      page.waitForResponse(
        (r) => /\/smwapi(\/|$)/.test(r.url()) && r.request().method() === 'POST'
      ),
      page.waitForResponse(
        (r) => r.url().includes(`/answers/${id}`) && r.request().method() === 'PUT'
      ),
      page.getByRole('button', { name: 'Save and submit to Wiki' }).click(),
    ]);
    expect(smwPost.status()).toBe(200);
    expect(answerPut.status()).toBe(200);
    await expect(page.locator('.form-wiki')).toContainText('Successfully submitted!');
    expect((await getAnswer(request, id)).authors).toBe('Wiki Author');

    const [smwDelete, answerDelete] = await Promise.all([
      page.waitForResponse(
        (r) => /\/smwapi(\/|$)/.test(r.url()) && r.request().method() === 'DELETE'
      ),
      page.waitForResponse(
        (r) =>
          r.url().includes(`/answers/${id}`) && r.request().method() === 'DELETE'
      ),
      page.getByRole('button', { name: 'Delete study here and on Wiki' }).click(),
    ]);
    expect(smwDelete.status()).toBe(200);
    expect(answerDelete.status()).toBe(204);
    await expect(page.locator('.study-header a', { hasText: title })).toHaveCount(0);
  });
});
