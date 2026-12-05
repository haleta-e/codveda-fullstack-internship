const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../src/app');
const db = require('../src/config/db');

const requestJson = async (baseUrl, path, { method = 'GET', body, cookie } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  const data = res.status === 204 ? null : await res.json();
  return { status: res.status, data, setCookie };
};

const runLiveVerification = async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  let createdSuggestionId = null;

  try {
    console.log(`Live verification server listening on ${baseUrl}`);

    const health = await requestJson(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'UP');

    const cats = await requestJson(baseUrl, '/api/categories');
    assert.equal(cats.status, 200);
    assert.equal(cats.data.data.length, 9);

    const opps = await requestJson(baseUrl, '/api/opportunities?sort=deadline');
    assert.equal(opps.status, 200);
    assert.ok(opps.data.data.length >= 1);

    const stats = await requestJson(baseUrl, '/api/opportunities/stats');
    assert.equal(stats.status, 200);
    assert.ok(stats.data.data.registered_users >= 3);

    // Student login
    const studentLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'student@menged.et', password: 'MengedDemo123!' },
    });
    assert.equal(studentLogin.status, 200);
    assert.ok(studentLogin.setCookie);
    const studentCookie = studentLogin.setCookie.split(';')[0];

    const profile = await requestJson(baseUrl, '/api/users/profile', { cookie: studentCookie });
    assert.equal(profile.status, 200);
    assert.ok(profile.data.data.profile_completion > 0);

    const analytics = await requestJson(baseUrl, '/api/applications/analytics?range=90d', {
      cookie: studentCookie,
    });
    assert.equal(analytics.status, 200);
    assert.ok(analytics.data.data.summary.total_tracked >= 4);
    assert.ok(Array.isArray(analytics.data.data.timeline));

    // RBAC check: student blocked from admin overview
    const forbiddenAdmin = await requestJson(baseUrl, '/api/admin/overview', {
      cookie: studentCookie,
    });
    assert.equal(forbiddenAdmin.status, 403);

    // Strict Opportunity Provider RBAC check: can view/submit submissions, blocked from student workspace
    const providerLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'provider@menged.et', password: 'MengedDemo123!' },
    });
    assert.equal(providerLogin.status, 200);
    const providerCookie = providerLogin.setCookie.split(';')[0];

    const providerMine = await requestJson(baseUrl, '/api/submissions/mine', { cookie: providerCookie });
    assert.equal(providerMine.status, 200);

    const providerBlockedApps = await requestJson(baseUrl, '/api/applications', { cookie: providerCookie });
    assert.equal(providerBlockedApps.status, 403);
    const providerBlockedSaved = await requestJson(baseUrl, '/api/saved-opportunities', { cookie: providerCookie });
    assert.equal(providerBlockedSaved.status, 403);
    const providerBlockedProfile = await requestJson(baseUrl, '/api/users/profile', { cookie: providerCookie });
    assert.equal(providerBlockedProfile.status, 403);

    // Public suggestion
    const suggest = await requestJson(baseUrl, '/api/submissions/suggest', {
      method: 'POST',
      body: {
        title: 'Live Verify Test Opportunity',
        organization_name: 'Verify Org',
        type: 'Internships',
        description: 'Temporary test submission.',
      },
    });
    assert.equal(suggest.status, 201);
    assert.equal(suggest.data.data.status, 'Pending');
    createdSuggestionId = suggest.data.data.id;

    // Admin login & overview
    const adminLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@menged.et', password: 'MengedDemo123!' },
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = adminLogin.setCookie.split(';')[0];

    const overview = await requestJson(baseUrl, '/api/admin/overview', { cookie: adminCookie });
    assert.equal(overview.status, 200);
    assert.ok(overview.data.data.metrics.pending_submissions >= 1);

    const sources = await requestJson(baseUrl, '/api/admin/sources', { cookie: adminCookie });
    assert.equal(sources.status, 200);
    assert.equal(sources.data.scheduler_enabled, true);

    console.log('ALL LIVE E2E API + POSTGRESQL CHECKS PASSED!');
  } finally {
    if (createdSuggestionId) {
      await db.query('DELETE FROM opportunity_submissions WHERE id = $1;', [createdSuggestionId]);
    }
    await new Promise((resolve) => server.close(resolve));
    await db.pool.end();
  }
};

runLiveVerification().catch((err) => {
  console.error('Live verification failed:', err);
  process.exit(1);
});
