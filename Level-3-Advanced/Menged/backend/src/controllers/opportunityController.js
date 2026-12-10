const opportunityQueries = require('../queries/opportunityQueries');
const userQueries = require('../queries/userQueries');
const notificationService = require('../services/notificationService');
const cache = require('../utils/cache');
const { scoreOpportunityForProfile } = require('../utils/matching');
const { isValidId, normalizeDeadlineInput, normalizeStringArray, validateOpportunityPayload } = require('../utils/validators');

/**
 * Lists published opportunities with filters, sorting, pagination, and personalized student matching.
 * @route GET /api/opportunities
 */
const getAllOpportunities = async (req, res, next) => {
  try {
    const cacheKey = `opp:list:${JSON.stringify(req.query)}`;
    let payload = cache.get(cacheKey);
    if (!payload) {
      const result = await opportunityQueries.listOpportunities(req.query, {
        includeUnpublished: false,
      });
      payload = {
        success: true,
        count: result.items.length,
        pagination: result.pagination,
        data: result.items,
      };
      cache.set(cacheKey, payload, 20000);
    }

    if (req.user && req.user.role === 'student') {
      const profile = await userQueries.getUserProfileByUserId(req.user.id);
      const scored = payload.data.map((item) => ({
        ...item,
        ...scoreOpportunityForProfile(item, profile),
      }));

      if (!req.query.sort || req.query.sort === 'recommended') {
        scored.sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
      }

      return res.status(200).json({
        ...payload,
        data: scored,
      });
    }

    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
};

/**
 * Returns featured active opportunities for homepage & discovery highlights.
 * @route GET /api/opportunities/featured
 */
const getFeaturedOpportunities = async (req, res, next) => {
  try {
    let items = await opportunityQueries.getFeaturedOpportunities(6);
    if (req.user && req.user.role === 'student') {
      const profile = await userQueries.getUserProfileByUserId(req.user.id);
      items = items
        .map((item) => ({ ...item, ...scoreOpportunityForProfile(item, profile) }))
        .sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
    }
    res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Returns dynamic platform statistics for the public landing page.
 * @route GET /api/opportunities/stats
 */
const getPlatformStats = async (req, res, next) => {
  try {
    const stats = await opportunityQueries.getPublicPlatformStats();
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Returns all active categories and opportunity counts.
 * @route GET /api/categories
 */
const getAllCategories = async (req, res, next) => {
  try {
    const categories = await opportunityQueries.listCategoriesWithCounts(false);
    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Returns a single opportunity by ID.
 * @route GET /api/opportunities/:id
 */
const getOpportunityById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid opportunity ID. ID must be a positive integer.',
      });
    }

    const opp = await opportunityQueries.getOpportunityById(id);
    if (!opp) {
      return res.status(404).json({
        success: false,
        message: `Opportunity with ID ${id} not found.`,
      });
    }

    if (opp.publication_status !== 'published' && req.user?.role !== 'admin') {
      return res.status(404).json({
        success: false,
        message: `Opportunity with ID ${id} not found.`,
      });
    }

    res.status(200).json({
      success: true,
      data: opp,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin-only: directly creates and publishes an opportunity.
 * @route POST /api/opportunities
 */
const createOpportunity = async (req, res, next) => {
  try {
    const errors = validateOpportunityPayload(req.body, { isSubmission: false, isPartial: false });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed for opportunity creation.',
        errors,
      });
    }

    const category = await opportunityQueries.resolveCategory({
      category_id: req.body.category_id,
      type: req.body.type,
    });
    if (!category) {
      return res.status(400).json({
        success: false,
        message: 'Selected opportunity category does not exist or is inactive.',
      });
    }

    const created = await opportunityQueries.createOpportunity({
      title: req.body.title.trim(),
      organization: req.body.organization.trim(),
      organization_logo: req.body.organization_logo?.trim() || null,
      category_id: category.id,
      type: category.name,
      field: req.body.field?.trim() || null,
      description: req.body.description.trim(),
      eligibility: req.body.eligibility?.trim() || null,
      education_requirements: req.body.education_requirements?.trim() || null,
      required_skills: normalizeStringArray(req.body.required_skills),
      work_arrangement: req.body.work_arrangement || 'Unspecified',
      location: req.body.location?.trim() || null,
      deadline: normalizeDeadlineInput(req.body.deadline),
      application_instructions: req.body.application_instructions?.trim() || null,
      source_url: req.body.source_url?.trim() || null,
      application_url: req.body.application_url?.trim() || null,
      is_featured: Boolean(req.body.is_featured),
      publication_status: req.body.publication_status || 'published',
      source_type: 'admin',
      created_by: req.user.id,
    });

    cache.invalidatePrefix('opp:');
    cache.invalidatePrefix('cat:');

    if (created.publication_status === 'published') {
      notificationService.notifyNewOpportunity(created).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: 'Opportunity created successfully.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin-only: updates an existing opportunity.
 * @route PUT /api/opportunities/:id
 */
const updateOpportunity = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid opportunity ID. ID must be a positive integer.',
      });
    }

    const existing = await opportunityQueries.getOpportunityById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: `Opportunity with ID ${id} not found.`,
      });
    }

    const errors = validateOpportunityPayload(req.body, { isSubmission: false, isPartial: true });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed for opportunity update.',
        errors,
      });
    }

    let resolvedCat = null;
    if (req.body.category_id !== undefined || req.body.type !== undefined) {
      resolvedCat = await opportunityQueries.resolveCategory({
        category_id: req.body.category_id,
        type: req.body.type,
      });
      if (!resolvedCat) {
        return res.status(400).json({
          success: false,
          message: 'Selected category does not exist or is inactive.',
        });
      }
    }

    const updated = await opportunityQueries.updateOpportunity(id, {
      title: req.body.title?.trim(),
      organization: req.body.organization?.trim(),
      organization_logo:
        req.body.organization_logo !== undefined ? req.body.organization_logo?.trim() || null : undefined,
      category_id: resolvedCat ? resolvedCat.id : undefined,
      type: resolvedCat ? resolvedCat.name : undefined,
      field: req.body.field !== undefined ? req.body.field?.trim() || null : undefined,
      description: req.body.description?.trim(),
      eligibility: req.body.eligibility !== undefined ? req.body.eligibility?.trim() || null : undefined,
      education_requirements:
        req.body.education_requirements !== undefined
          ? req.body.education_requirements?.trim() || null
          : undefined,
      required_skills:
        req.body.required_skills !== undefined ? normalizeStringArray(req.body.required_skills) : undefined,
      work_arrangement: req.body.work_arrangement,
      location: req.body.location !== undefined ? req.body.location?.trim() || null : undefined,
      deadline: req.body.deadline !== undefined ? normalizeDeadlineInput(req.body.deadline) : undefined,
      application_instructions:
        req.body.application_instructions !== undefined
          ? req.body.application_instructions?.trim() || null
          : undefined,
      source_url: req.body.source_url !== undefined ? req.body.source_url?.trim() || null : undefined,
      application_url:
        req.body.application_url !== undefined ? req.body.application_url?.trim() || null : undefined,
      is_featured: req.body.is_featured,
      publication_status: req.body.publication_status,
    });

    res.status(200).json({
      success: true,
      message: 'Opportunity updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin-only: deletes an opportunity.
 * @route DELETE /api/opportunities/:id
 */
const deleteOpportunity = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid opportunity ID. ID must be a positive integer.',
      });
    }

    const deleted = await opportunityQueries.deleteOpportunity(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: `Opportunity with ID ${id} not found.`,
      });
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllOpportunities,
  getFeaturedOpportunities,
  getPlatformStats,
  getAllCategories,
  getOpportunityById,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
};
