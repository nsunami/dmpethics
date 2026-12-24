const { test, expect } = require('@playwright/test');
const { API_BASE } = require('./support');

test.describe('backend API smoke', () => {
  test('recommends studies with overlapping topics and ignores empty topics', async ({ request }) => {
    const suffix = Date.now();
    const createdIds = [];
    try {
      for (const [name, topics] of [
        [`E2E Rec Source ${suffix}`, ['human', 'gmo']],
        [`E2E Rec Target ${suffix}`, ['human', 'gmo', 'animals']],
        [`E2E Rec Unrelated ${suffix}`, []],
      ]) {
        const response = await request.post(`${API_BASE}/answers`, {
          data: { answer: { study: name, data: '{}', topics } },
        });
        expect(response.status()).toBe(201);
        createdIds.push((await response.json()).id);
      }

      const show = await request.get(`${API_BASE}/answers/${createdIds[0]}`);
      expect(show.status()).toBe(200);
      const body = await show.json();
      expect(body.recommendations).toContain(createdIds[1]);
      expect(body.recommendations).not.toContain(createdIds[2]);
    } finally {
      for (const id of createdIds) await request.delete(`${API_BASE}/answers/${id}`);
    }
  });

  test('answers, checklists, study details and users endpoints respond', async ({ request }) => {
    const answers = await request.get(`${API_BASE}/answers/`);
    expect(answers.status()).toBe(200);
    expect(Array.isArray(await answers.json())).toBe(true);

    const users = await request.get(`${API_BASE}/users/`);
    expect(users.status()).toBe(200);
    expect(Array.isArray(await users.json())).toBe(true);

    const checklist = await request.post(`${API_BASE}/checklists`, {
      data: { checklist: { study_id: 'e2e-api-smoke', list: [{ label: 'item', checked: false }] } },
    });
    expect(checklist.status()).toBe(201);
    const checklistId = (await checklist.json()).id;
    try {
      const updated = await request.put(`${API_BASE}/checklists/${checklistId}`, {
        data: { checklist: { list: [{ label: 'item', checked: true }] } },
      });
      expect(updated.status()).toBe(200);
      expect((await request.get(`${API_BASE}/checklists/${checklistId}`)).status()).toBe(200);
    } finally {
      expect((await request.delete(`${API_BASE}/checklists/${checklistId}`)).status()).toBe(204);
    }

    const detail = await request.post(`${API_BASE}/study_details`, {
      data: {
        study_detail: {
          institution: 'E2E Institute',
          study_id: 'e2e-api-smoke-study',
          study_description: 'API smoke test study',
        },
      },
    });
    expect(detail.status()).toBe(201);
    const detailId = (await detail.json()).id;
    try {
      const updated = await request.put(`${API_BASE}/study_details/${detailId}`, {
        data: { study_detail: { institution: 'E2E Institute Updated' } },
      });
      expect(updated.status()).toBe(200);
      expect((await updated.json()).institution).toBe('E2E Institute Updated');
      expect((await request.get(`${API_BASE}/study_details/${detailId}`)).status()).toBe(200);
    } finally {
      expect((await request.delete(`${API_BASE}/study_details/${detailId}`)).status()).toBe(204);
    }
  });
});
