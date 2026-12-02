const test = require('node:test');
const assert = require('node:assert/strict');

const collectorService = require('../src/services/collectorService');
const collectionQueries = require('../src/queries/collectionQueries');
const opportunityQueries = require('../src/queries/opportunityQueries');
const submissionQueries = require('../src/queries/submissionQueries');

test('Collector Service: Tier 2 (auto_publish=false) routes valid non-duplicate items to Pending submissions', async (t) => {
  const originalFetch = global.fetch;
  const createdSubmissions = [];
  const createdOpps = [];
  let recordedStatus = null;

  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      data: [
        {
          fields: {
            title: 'Junior Software Intern in Ethiopia',
            body: '<p>Build web platforms with React.</p>',
            url: 'https://example.com/item-new',
            date: { closing: '2030-05-01' },
            source: [{ name: 'Tech NGO' }],
            country: [{ name: 'Ethiopia' }],
          },
        },
        {
          fields: {
            title: 'Duplicate Software Intern',
            body: 'Already imported',
            url: 'https://example.com/item-dup',
            date: { closing: '2030-05-01' },
          },
        },
        {
          fields: {
            title: 'Expired Software Intern',
            body: 'Past deadline',
            url: 'https://example.com/item-expired',
            date: { closing: '2020-01-01' },
          },
        },
        {
          fields: {
            title: 'Senior Accounting Director',
            body: 'Unrelated keyword',
            url: 'https://example.com/item-filtered',
            date: { closing: '2030-05-01' },
          },
        },
      ],
    }),
  });

  t.mock.method(collectionQueries, 'isDuplicateSourceUrl', async (url) => url === 'https://example.com/item-dup');
  t.mock.method(opportunityQueries, 'resolveCategory', async ({ type }) => ({ id: 1, name: type || 'Internships' }));
  t.mock.method(submissionQueries, 'createSubmission', async (data) => {
    createdSubmissions.push(data);
    return { id: 101, ...data };
  });
  t.mock.method(opportunityQueries, 'createOpportunity', async (data) => {
    createdOpps.push(data);
    return { id: 201, ...data };
  });
  t.mock.method(collectionQueries, 'recordSyncStatus', async (id, payload) => {
    recordedStatus = { id, ...payload };
  });

  try {
    const summary = await collectorService.syncSingleSource({
      id: 7,
      name: 'Test JSON Feed',
      source_kind: 'json_api',
      feed_url: 'https://example.com/api/jobs',
      default_category_id: 1,
      default_category_name: 'Internships',
      default_field: 'Software Engineering',
      keyword_filters: ['intern', 'software'],
      auto_publish: false,
    });

    assert.equal(summary.status, 'success');
    assert.equal(summary.imported, 1);
    assert.equal(summary.skipped_duplicates, 1);
    assert.equal(summary.skipped_expired, 1);
    assert.equal(summary.skipped_filter, 1);
    assert.equal(createdSubmissions.length, 1);
    assert.equal(createdSubmissions[0].submission_origin, 'automated');
    assert.equal(createdOpps.length, 0);
    assert.equal(recordedStatus.status, 'success');
    assert.equal(recordedStatus.count, 1);
  } finally {
    global.fetch = originalFetch;
  }
});

test('Collector Service: Tier 1 (auto_publish=true) publishes directly to opportunities', async (t) => {
  const originalFetch = global.fetch;
  const createdOpps = [];
  const createdSubmissions = [];

  global.fetch = async () => ({
    ok: true,
    json: async () => [
      {
        title: '2030 Ethiopian Graduate Scholarship',
        organization: 'Academic Foundation',
        description: 'Full tuition scholarship.',
        url: 'https://example.com/scholarship-2030',
        deadline: '2030-08-15',
      },
    ],
  });

  t.mock.method(collectionQueries, 'isDuplicateSourceUrl', async () => false);
  t.mock.method(opportunityQueries, 'resolveCategory', async ({ type }) => ({ id: 2, name: type || 'Scholarships' }));
  t.mock.method(opportunityQueries, 'createOpportunity', async (data) => {
    createdOpps.push(data);
    return { id: 301, ...data };
  });
  t.mock.method(submissionQueries, 'createSubmission', async (data) => {
    createdSubmissions.push(data);
    return { id: 302, ...data };
  });
  t.mock.method(collectionQueries, 'recordSyncStatus', async () => {});

  try {
    const summary = await collectorService.syncSingleSource({
      id: 8,
      name: 'Trusted Official API',
      source_kind: 'json_api',
      feed_url: 'https://example.com/api/scholarships',
      default_category_id: 2,
      default_category_name: 'Scholarships',
      keyword_filters: [],
      auto_publish: true,
    });

    assert.equal(summary.status, 'success');
    assert.equal(summary.imported, 1);
    assert.equal(summary.auto_published, true);
    assert.equal(createdOpps.length, 1);
    assert.equal(createdOpps[0].source_type, 'automated');
    assert.equal(createdOpps[0].publication_status, 'published');
    assert.equal(createdSubmissions.length, 0);
  } finally {
    global.fetch = originalFetch;
  }
});
