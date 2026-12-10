/**
 * Shared validation and sanitization helpers used across controllers.
 */

const VALID_ROLES = ['student', 'opportunity_provider', 'admin'];
const VALID_WORK_ARRANGEMENTS = ['On-site', 'Remote', 'Hybrid', 'Unspecified'];
const VALID_PUBLICATION_STATUSES = ['published', 'archived', 'draft'];
const VALID_APPLICATION_STATUSES = [
  'Interested',
  'Preparing',
  'Applied',
  'Assessment',
  'Interview',
  'Accepted',
  'Rejected',
  'Withdrawn',
];
const VALID_REQUEST_STATUSES = ['Open', 'In Review', 'Fulfilled', 'Closed'];

/**
 * Checks whether a route parameter is a positive integer ID.
 */
const isValidId = (id) => {
  if (id === undefined || id === null) return false;
  const parsed = Number.parseInt(String(id), 10);
  return !Number.isNaN(parsed) && parsed > 0 && String(parsed) === String(id).trim();
};

/**
 * Validates HTTP/HTTPS URLs.
 */
const isValidUrl = (value) => {
  if (!value || typeof value !== 'string') return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

/**
 * Validates strict YYYY-MM-DD date strings.
 */
const isValidDate = (dateString) => {
  if (!dateString || typeof dateString !== 'string') return false;
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateString.trim())) return false;
  const parsed = new Date(`${dateString.trim()}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().startsWith(dateString.trim());
};

/**
 * Validates standard email syntax and rejects obvious numeric-prefix domain typos (e.g. @56.gmail.com).
 */
const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(trimmed)) return false;
  const domain = trimmed.split('@')[1];
  // Reject domains whose first label is purely digits (e.g. @56.gmail.com)
  if (/^\d+\./.test(domain)) return false;
  return true;
};

/**
 * Normalizes comma-separated strings or arrays into a clean deduplicated string array.
 */
const normalizeStringArray = (value) => {
  if (!value) return [];
  const rawList = Array.isArray(value)
    ? value
    : String(value)
        .split(',')
        .map((item) => item.trim());
  const seen = new Set();
  const result = [];
  for (const item of rawList) {
    const clean = String(item || '').trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      result.push(clean);
    }
  }
  return result;
};

/**
 * Validates opportunity / submission payloads uniformly.
 */
const validateOpportunityPayload = (data, { isSubmission = false, isPartial = false } = {}) => {
  const errors = [];
  const orgValue = isSubmission ? data.organization_name ?? data.organization : data.organization;
  const orgLabel = isSubmission ? 'Organization name' : 'Organization';

  if (!isPartial || data.title !== undefined) {
    if (!data.title || typeof data.title !== 'string' || !data.title.trim()) {
      errors.push('Title is required and must be a non-empty string.');
    } else if (data.title.trim().length > 200) {
      errors.push('Title cannot exceed 200 characters.');
    }
  }

  if (!isPartial || orgValue !== undefined) {
    if (!orgValue || typeof orgValue !== 'string' || !orgValue.trim()) {
      errors.push(`${orgLabel} is required and must be a non-empty string.`);
    } else if (orgValue.trim().length > 200) {
      errors.push(`${orgLabel} cannot exceed 200 characters.`);
    }
  }

  if (!isPartial || (data.type !== undefined || data.category_id !== undefined)) {
    const hasType = typeof data.type === 'string' && data.type.trim().length > 0;
    const hasCatId = data.category_id !== undefined && data.category_id !== null && isValidId(data.category_id);
    if (!hasType && !hasCatId) {
      errors.push('A valid category (type or category_id) is required.');
    }
  }

  if (!isPartial || data.description !== undefined) {
    if (!data.description || typeof data.description !== 'string' || !data.description.trim()) {
      errors.push('Description is required and must be a non-empty string.');
    }
  }

  if (data.deadline !== undefined && data.deadline !== null && String(data.deadline).trim() !== '') {
    const raw = String(data.deadline).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw) && !isValidDate(raw)) {
      errors.push('Deadline must be a valid calendar date in YYYY-MM-DD format.');
    }
  }

  if (data.application_url) {
    if (!isValidUrl(data.application_url)) {
      errors.push('Application URL must be a valid HTTP or HTTPS URL.');
    }
  }

  if (data.source_url) {
    if (!isValidUrl(data.source_url)) {
      errors.push('Source URL must be a valid HTTP or HTTPS URL.');
    }
  }

  if (data.organization_logo) {
    if (!isValidUrl(data.organization_logo)) {
      errors.push('Organization logo must be a valid HTTP or HTTPS URL.');
    }
  }

  if (data.work_arrangement && !VALID_WORK_ARRANGEMENTS.includes(data.work_arrangement)) {
    errors.push(`Work arrangement must be one of: ${VALID_WORK_ARRANGEMENTS.join(', ')}.`);
  }

  if (!isSubmission && data.publication_status && !VALID_PUBLICATION_STATUSES.includes(data.publication_status)) {
    errors.push(`Publication status must be one of: ${VALID_PUBLICATION_STATUSES.join(', ')}.`);
  }

  return errors;
};

const normalizeDeadlineInput = (raw) => {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;
  if (isValidDate(trimmed)) return trimmed.slice(0, 10);
  return null;
};

module.exports = {
  VALID_ROLES,
  VALID_WORK_ARRANGEMENTS,
  VALID_PUBLICATION_STATUSES,
  VALID_APPLICATION_STATUSES,
  VALID_REQUEST_STATUSES,
  isValidId,
  isValidUrl,
  isValidDate,
  normalizeDeadlineInput,
  isValidEmail,
  normalizeStringArray,
  validateOpportunityPayload,
};
