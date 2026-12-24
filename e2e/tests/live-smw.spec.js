const { test, expect } = require('@playwright/test');
const {
  API_BASE,
  uniqueName,
  createAnswer,
  deleteAnswersByTitle,
  openStudy,
} = require('./support');

const SMW_URL = (process.env.SMW_PUBLIC_URL || 'http://localhost:8080/smw').replace(/\/$/, '');

test.describe('live Semantic MediaWiki', () => {
  let title;
  let answerId;
  let wikiPageDeleted;

  test.skip(!process.env.SMW_E2E, 'Set SMW_E2E=1 and start docker compose --profile smw');

  test.afterEach(async ({ request }) => {
    if (answerId && !wikiPageDeleted) {
      await request.delete(`${API_BASE}/smwapi/${answerId}`).catch(() => {});
    }
    if (title) await deleteAnswersByTitle(request, title);
  });

  test('publishes a study to MediaWiki/SMW and deletes the wiki page', async ({
    page,
    request,
  }) => {
    title = uniqueName('LiveSmw');
    answerId = await createAnswer(request, title);
    wikiPageDeleted = false;

    await openStudy(page, title);
    await expect(
      page.locator('a', { hasText: "View your study's wiki page" })
    ).toHaveAttribute('href', `${SMW_URL}/index.php/${answerId}`);

    await page.fill('input[name=author]', 'Live E2E Author');
    await page.fill('input[name=applicationpid]', 'PID-LIVE-E2E');
    await page.selectOption('select[name=status]', 'Pending');
    await page.fill('input[name=institution]', 'Live E2E University');
    await page.fill('input[name=country]', 'Testland');
    await page.fill('input[name=topics]', 'human,gmo');
    await page.fill('textarea[name=studydesc]', 'Live SMW E2E description');

    const [smwPost, answerPut] = await Promise.all([
      page.waitForResponse(
        (r) => /\/smwapi(\/|$)/.test(r.url()) && r.request().method() === 'POST'
      ),
      page.waitForResponse(
        (r) =>
          r.url().includes(`/answers/${answerId}`) && r.request().method() === 'PUT'
      ),
      page.getByRole('button', { name: 'Save and submit to Wiki' }).click(),
    ]);
    expect(smwPost.status()).toBe(200);
    expect(answerPut.status()).toBe(200);
    await expect(page.locator('.form-wiki')).toContainText('Successfully submitted!');

    const wikiQuery = `${SMW_URL}/api.php?action=query&titles=${encodeURIComponent(
      answerId
    )}&prop=revisions&rvprop=content&rvslots=main&format=json`;
    const wikiResponse = await request.get(wikiQuery);
    expect(wikiResponse.status()).toBe(200);
    const wikiData = await wikiResponse.json();
    const wikiPage = Object.values(wikiData.query.pages)[0];
    expect(wikiPage.missing).toBeUndefined();
    const content = wikiPage.revisions[0].slots.main['*'];
    expect(content).toContain(`|StudyTitle=${title}`);
    expect(content).toContain('|PID=PID-LIVE-E2E');
    expect(content).toContain('|Country=Testland');
    expect(content).toContain('|Keywords=human,gmo');

    const [smwDelete, answerDelete] = await Promise.all([
      page.waitForResponse(
        (r) => /\/smwapi(\/|$)/.test(r.url()) && r.request().method() === 'DELETE'
      ),
      page.waitForResponse(
        (r) =>
          r.url().includes(`/answers/${answerId}`) && r.request().method() === 'DELETE'
      ),
      page.getByRole('button', { name: 'Delete study here and on Wiki' }).click(),
    ]);
    expect(smwDelete.status()).toBe(200);
    expect(answerDelete.status()).toBe(204);
    wikiPageDeleted = true;
    await expect(page.locator('.study-header a', { hasText: title })).toHaveCount(0);

    const deletedWikiData = await (await request.get(wikiQuery)).json();
    expect(Object.values(deletedWikiData.query.pages)[0]).toHaveProperty('missing');
  });
});
