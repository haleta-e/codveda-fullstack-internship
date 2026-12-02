const collectionQueries = require('../queries/collectionQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const collectorService = require('../services/collectorService');
const { isValidId, isValidUrl, normalizeStringArray } = require('../utils/validators');

/**
 * Admin: lists all configured automated collection sources.
 * @route GET /api/admin/sources
 */
const listSources = async (req, res, next) => {
  try {
    const sources = await collectionQueries.listCollectionSources(false);
    res.status(200).json({
      success: true,
      scheduler_enabled: process.env.ENABLE_AUTO_COLLECTOR === 'true',
      scheduler_cron: process.env.AUTO_COLLECTOR_CRON || '0 */12 * * *',
      count: sources.length,
      data: sources,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin: adds a new RSS or JSON API collection source.
 * @route POST /api/admin/sources
 */
const createSource = async (req, res, next) => {
  try {
    const {
      name,
      source_kind,
      feed_url,
      default_category_id,
      default_type,
      default_field,
      keyword_filters,
      auto_publish,
      is_active,
    } = req.body;

    const errors = [];
    if (!name || !name.trim()) errors.push('Source name is required.');
    if (!['rss', 'json_api'].includes(source_kind)) errors.push('source_kind must be rss or json_api.');
    if (!isValidUrl(feed_url)) errors.push('A valid HTTP/HTTPS feed_url is required.');

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }

    let resolvedCategory = null;
    if (default_category_id || default_type) {
      resolvedCategory = await opportunityQueries.resolveCategory({
        category_id: default_category_id,
        type: default_type,
      });
    }

    const created = await collectionQueries.createCollectionSource(
      {
        name,
        source_kind,
        feed_url,
        default_category_id: resolvedCategory ? resolvedCategory.id : null,
        default_field: default_field?.trim() || null,
        keyword_filters: normalizeStringArray(keyword_filters),
        auto_publish,
        is_active,
      },
      req.user.id
    );

    res.status(201).json({
      success: true,
      message: 'Collection source created successfully.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin: updates an existing collection source (e.g., toggle auto_publish or active status).
 * @route PUT /api/admin/sources/:id
 */
const updateSource = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid source ID.' });
    }
    if (req.body.feed_url && !isValidUrl(req.body.feed_url)) {
      return res.status(400).json({ success: false, message: 'Invalid feed_url.' });
    }

    const updated = await collectionQueries.updateCollectionSource(id, {
      ...req.body,
      keyword_filters:
        req.body.keyword_filters !== undefined ? normalizeStringArray(req.body.keyword_filters) : undefined,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Collection source not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'Collection source updated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin: manually triggers automated collection for a specific source or all active sources.
 * @route POST /api/admin/sources/sync
 */
const triggerSync = async (req, res, next) => {
  try {
    const { source_id } = req.body || {};

    if (source_id) {
      if (!isValidId(source_id)) {
        return res.status(400).json({ success: false, message: 'Invalid source_id.' });
      }
      const source = await collectionQueries.getCollectionSourceById(source_id);
      if (!source) {
        return res.status(404).json({ success: false, message: 'Collection source not found.' });
      }
      const result = await collectorService.syncSingleSource(source);
      return res.status(200).json({
        success: true,
        message: `Synced source "${source.name}".`,
        data: [result],
      });
    }

    const results = await collectorService.syncAllActiveSources();
    res.status(200).json({
      success: true,
      message: `Synchronized ${results.length} active source(s).`,
      data: results,
    });
  } catch (err) {
    next(err);
  }
};

const deleteSource = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid source ID.' });
    }
    const deleted = await collectionQueries.deleteCollectionSource(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Collection source not found.' });
    }
    res.status(200).json({ success: true, message: 'Collection source removed.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  listSources,
  createSource,
  updateSource,
  deleteSource,
  triggerSync,
};
