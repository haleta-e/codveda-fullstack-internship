const test = require('node:test');
const assert = require('node:assert/strict');

const validators = require('../src/utils/validators');
const { signToken, verifyToken } = require('../src/utils/jwt');
const { computeProfileCompletion } = require('../src/queries/userQueries');
const { parsePagination } = require('../src/utils/queryHelpers');
const {
  stripHtml,
  parseFutureDateOrNull,
  inferCategoryName,
  matchesKeywordFilters,
} = require('../src/services/collectorService');
const { authorizeRoles } = require('../src/middleware/auth');

test('Validators: IDs, URLs, dates, emails, and array normalization', () => {
  assert.equal(validators.isValidId('15'), true);
  assert.equal(validators.isValidId('0'), false);
  assert.equal(validators.isValidId('-3'), false);
  assert.equal(validators.isValidId('abc'), false);

  assert.equal(validators.isValidUrl('https://menged.et/apply'), true);
  assert.equal(validators.isValidUrl('ftp://invalid.com'), false);
  assert.equal(validators.isValidUrl('not-a-url'), false);

  assert.equal(validators.isValidDate('2027-05-15'), true);
  assert.equal(validators.isValidDate('2027-02-30'), false);
  assert.equal(validators.isValidDate('15-05-2027'), false);

  assert.equal(validators.isValidEmail('student@aau.edu.et'), true);
  assert.equal(validators.isValidEmail('etsegenetamsalu56@gmail.com'), true);
  assert.equal(validators.isValidEmail('etsegenetamsalu@56.gmail.com'), false);
  assert.equal(validators.isValidEmail('bad-email'), false);

  assert.deepEqual(
    validators.normalizeStringArray('React, Node.js, react,  SQL '),
    ['React', 'Node.js', 'SQL']
  );
});

test('Validators: validateOpportunityPayload checks required fields and URLs', () => {
  const invalidErrors = validators.validateOpportunityPayload({
    title: '',
    organization: '',
    description: '',
    application_url: 'bad-url',
  });
  assert.ok(invalidErrors.length >= 4);

  const validErrors = validators.validateOpportunityPayload({
    title: 'Software Intern',
    organization: 'TechEthio',
    type: 'Internships',
    description: 'Build APIs and UIs.',
    deadline: '2027-12-01',
    application_url: 'https://example.com/apply',
    work_arrangement: 'Hybrid',
  });
  assert.deepEqual(validErrors, []);
});

test('JWT: signToken and verifyToken round-trip user identity', () => {
  const token = signToken({ id: 42, role: 'student', email: 's@menged.et' });
  const decoded = verifyToken(token);
  assert.equal(decoded.id, 42);
  assert.equal(decoded.role, 'student');
  assert.equal(decoded.email, 's@menged.et');
});

test('Profile Completion: calculates accurate percentage', () => {
  assert.equal(computeProfileCompletion(null), 0);
  assert.equal(
    computeProfileCompletion({
      education_level: 'Undergraduate',
      university: 'AAU',
      academic_field: 'CS',
      graduation_year: 2027,
      skills: ['React'],
      interests: ['Internships'],
      career_interests: ['Backend'],
      preferred_location: 'Addis Ababa',
      bio: 'Hello',
    }),
    100
  );
});

test('Query Helpers: parsePagination bounds page and limit safely', () => {
  assert.deepEqual(parsePagination({ page: '2', limit: '10' }), { page: 2, limit: 10, offset: 10 });
  assert.deepEqual(parsePagination({ page: '-1', limit: '999' }, 12, 50), { page: 1, limit: 50, offset: 0 });
});

test('Collector Service helpers: HTML stripping, category guessing, keyword filtering, and expiry', () => {
  assert.equal(stripHtml('<p>Hello <b>World</b></p>'), 'Hello World');
  assert.equal(inferCategoryName('2027 MSc Scholarship in AI'), 'Scholarships');
  assert.equal(inferCategoryName('Remote Frontend Developer Job'), 'Remote jobs');
  assert.equal(
    matchesKeywordFilters({ title: 'Junior Software Intern', description: '', organization: '' }, ['intern', 'data']),
    true
  );
  assert.equal(
    matchesKeywordFilters({ title: 'Senior HR Director', description: '', organization: '' }, ['intern', 'software']),
    false
  );

  const past = parseFutureDateOrNull('2020-01-01');
  assert.equal(past.valid, false);
  const future = parseFutureDateOrNull('2030-01-01');
  assert.equal(future.valid, true);
  assert.equal(future.value, '2030-01-01');
});

test('Middleware: authorizeRoles enforces role restrictions', () => {
  const adminOnly = authorizeRoles('admin');
  let statusSent = null;
  let bodySent = null;
  let nextCalled = false;

  const mockRes = {
    status(code) {
      statusSent = code;
      return this;
    },
    json(payload) {
      bodySent = payload;
      return this;
    },
  };

  adminOnly({ user: { id: 1, role: 'student' } }, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(statusSent, 403);
  assert.equal(bodySent.success, false);
  assert.equal(nextCalled, false);

  adminOnly({ user: { id: 2, role: 'admin' } }, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});
