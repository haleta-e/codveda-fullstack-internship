const Parser = require('rss-parser');
const collectionQueries = require('../queries/collectionQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const submissionQueries = require('../queries/submissionQueries');
const { isValidUrl } = require('../utils/validators');

const rssParser = new Parser({ timeout: 10000 });

/**
 * Strips HTML tags and collapses excessive whitespace from RSS/API descriptions.
 */
const stripHtml = (raw) => {
  if (!raw) return '';
  return String(raw)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Formats an optional date value into YYYY-MM-DD, returning null if invalid or already expired.
 */
const parseFutureDateOrNull = (rawDate) => {
  if (!rawDate) return { valid: true, value: null };
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return { valid: true, value: null };
  const isoDate = parsed.toISOString().slice(0, 10);
  const todayIso = new Date().toISOString().slice(0, 10);
  if (isoDate < todayIso) {
    return { valid: false, value: isoDate }; // Expired item
  }
  return { valid: true, value: isoDate };
};

/**
 * Infers an opportunity category name from text keywords if source doesn't force one.
 */
const inferCategoryName = (text, fallbackName = 'Internships') => {
  const lower = text.toLowerCase();
  if (lower.includes('scholarship') || lower.includes('tuition') || lower.includes('grant')) return 'Scholarships';
  if (lower.includes('fellowship')) return 'Fellowships';
  if (lower.includes('hackathon') || lower.includes('competition')) return 'Competitions & Hackathons';
  if (lower.includes('training') || lower.includes('bootcamp') || lower.includes('workshop')) return 'Training programs';
  if (lower.includes('remote')) return 'Remote jobs';
  if (lower.includes('graduate')) return 'Graduate Programs';
  if (lower.includes('volunteer')) return 'Volunteering';
  if (lower.includes('conference') || lower.includes('summit')) return 'Conferences & Events';
  if (lower.includes('intern')) return 'Internships';
  return fallbackName;
};

/**
 * Normalizes items fetched from a JSON API (supports ReliefWeb v1 structure and generic arrays).
 */
const parseJsonApiItems = async (feedUrl) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(feedUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from source API`);
    }
    const json = await response.json();
    const rawItems = Array.isArray(json)
      ? json
      : Array.isArray(json.data)
      ? json.data
      : Array.isArray(json.jobs)
      ? json.jobs
      : Array.isArray(json.items)
      ? json.items
      : [];

    return rawItems.map((entry) => {
      // ReliefWeb format places attributes inside entry.fields
      const fields = entry.fields || entry;
      const orgFromArray = Array.isArray(fields.source) && fields.source[0]?.name ? fields.source[0].name : null;
      const countryFromArray = Array.isArray(fields.country) && fields.country[0]?.name ? fields.country[0].name : null;

      return {
        title: fields.title || entry.title || 'Untitled Opportunity',
        organization: fields.company_name || fields.organization || orgFromArray || 'Partner Organization',
        description: stripHtml(fields.body || fields.description || fields.summary || fields.title || ''),
        source_url: fields.url || entry.href || fields.link || null,
        application_url: fields.application_url || fields.how_to_apply || fields.url || fields.link || null,
        deadline: fields.date?.closing || fields.deadline || null,
        location: fields.candidate_required_location || fields.location || countryFromArray || 'Ethiopia / Remote',
      };
    });
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Normalizes items fetched from an RSS feed.
 */
const parseRssItems = async (feedUrl) => {
  const feed = await rssParser.parseURL(feedUrl);
  const feedTitle = feed.title || 'RSS Partner';
  return (feed.items || []).map((item) => ({
    title: (item.title || 'Untitled Opportunity').trim(),
    organization: item.creator || item.author || feedTitle,
    description: stripHtml(item.contentSnippet || item.content || item.summary || item.title || ''),
    source_url: item.link || item.guid || null,
    application_url: item.link || null,
    deadline: item.isoDate ? null : null,
    location: 'See Source Details',
  }));
};

/**
 * Checks whether an item matches configured keyword filters (if any are specified).
 */
const matchesKeywordFilters = (item, keywordFilters) => {
  if (!Array.isArray(keywordFilters) || keywordFilters.length === 0) return true;
  const haystack = `${item.title} ${item.description} ${item.organization}`.toLowerCase();
  return keywordFilters.some((kw) => haystack.includes(String(kw).toLowerCase()));
};

/**
 * Runs collection for a single configured source.
 * Deduplicates by source_url, skips expired items, and routes to either
 * `opportunities` (if auto_publish=true) or `opportunity_submissions` (Pending).
 */
const syncSingleSource = async (source) => {
  let importedCount = 0;
  let skippedDuplicates = 0;
  let skippedExpired = 0;
  let skippedFilter = 0;

  try {
    const rawItems =
      source.source_kind === 'rss'
        ? await parseRssItems(source.feed_url)
        : await parseJsonApiItems(source.feed_url);

    const fallbackCategoryName = source.default_category_name || 'Internships';

    for (const item of rawItems.slice(0, 25)) {
      if (!item.title || !item.description) continue;
      if (!matchesKeywordFilters(item, source.keyword_filters)) {
        skippedFilter += 1;
        continue;
      }

      const deadlineCheck = parseFutureDateOrNull(item.deadline);
      if (!deadlineCheck.valid) {
        skippedExpired += 1;
        continue;
      }

      const cleanSourceUrl = isValidUrl(item.source_url) ? item.source_url.trim() : null;
      const cleanApplyUrl = isValidUrl(item.application_url) ? item.application_url.trim() : cleanSourceUrl;

      if (cleanSourceUrl && (await collectionQueries.isDuplicateSourceUrl(cleanSourceUrl))) {
        skippedDuplicates += 1;
        continue;
      }

      const guessedCategory = inferCategoryName(
        `${item.title} ${item.description}`,
        fallbackCategoryName
      );
      const resolvedCategory =
        (await opportunityQueries.resolveCategory({ type: guessedCategory })) ||
        (source.default_category_id
          ? await opportunityQueries.resolveCategory({ category_id: source.default_category_id })
          : await opportunityQueries.resolveCategory({ type: 'Internships' }));

      if (!resolvedCategory) continue;

      const commonFields = {
        title: item.title.slice(0, 200),
        category_id: resolvedCategory.id,
        type: resolvedCategory.name,
        field: source.default_field || null,
        description: item.description.slice(0, 4000),
        eligibility: 'Refer to the official source link for full eligibility criteria.',
        work_arrangement: item.title.toLowerCase().includes('remote') ? 'Remote' : 'Unspecified',
        location: item.location ? item.location.slice(0, 150) : null,
        deadline: deadlineCheck.value,
        source_url: cleanSourceUrl,
        application_url: cleanApplyUrl,
      };

      if (source.auto_publish) {
        await opportunityQueries.createOpportunity({
          ...commonFields,
          organization: item.organization.slice(0, 200),
          publication_status: 'published',
          source_type: 'automated',
          is_featured: false,
        });
      } else {
        await submissionQueries.createSubmission({
          ...commonFields,
          organization_name: item.organization.slice(0, 200),
          submission_origin: 'automated',
          collection_source_id: source.id,
        });
      }

      importedCount += 1;
    }

    await collectionQueries.recordSyncStatus(source.id, {
      status: 'success',
      count: importedCount,
      error: null,
    });

    return {
      source_id: source.id,
      source_name: source.name,
      status: 'success',
      imported: importedCount,
      skipped_duplicates: skippedDuplicates,
      skipped_expired: skippedExpired,
      skipped_filter: skippedFilter,
      auto_published: Boolean(source.auto_publish),
    };
  } catch (err) {
    await collectionQueries.recordSyncStatus(source.id, {
      status: 'failed',
      count: importedCount,
      error: err.message,
    });
    return {
      source_id: source.id,
      source_name: source.name,
      status: 'failed',
      imported: importedCount,
      error: err.message,
    };
  }
};

/**
 * Syncs all active collection sources sequentially.
 */
const syncAllActiveSources = async () => {
  const sources = await collectionQueries.listCollectionSources(true);
  const summaries = [];
  for (const source of sources) {
    const summary = await syncSingleSource(source);
    summaries.push(summary);
  }
  return summaries;
};

module.exports = {
  stripHtml,
  parseFutureDateOrNull,
  inferCategoryName,
  matchesKeywordFilters,
  syncSingleSource,
  syncAllActiveSources,
};
