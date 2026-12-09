const requestQueries = require('../queries/requestQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const notificationService = require('../services/notificationService');
const { normalizeStringArray } = require('../utils/validators');

/**
 * Allows an authenticated user to request opportunities they want Menged to source.
 * @route POST /api/requests
 */
const createRequest = async (req, res, next) => {
  try {
    const {
      category_id,
      requested_type,
      preferred_type,
      academic_field,
      organization,
      location,
      preferred_location,
      education_level,
      skills,
      reference_url,
      description,
    } = req.body;

    if (!academic_field || typeof academic_field !== 'string' || !academic_field.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Academic field is required.',
      });
    }

    let resolvedCategory = null;
    if (category_id || requested_type || preferred_type) {
      resolvedCategory = await opportunityQueries.resolveCategory({
        category_id,
        type: preferred_type || requested_type,
      });
    }

    const created = await requestQueries.createOpportunityRequest(req.user.id, {
      category_id: resolvedCategory ? resolvedCategory.id : null,
      requested_type: resolvedCategory ? resolvedCategory.name : (preferred_type || requested_type)?.trim() || null,
      preferred_type: (preferred_type || requested_type)?.trim() || null,
      academic_field: academic_field.trim(),
      organization: organization?.trim() || null,
      location: location?.trim() || null,
      preferred_location: (preferred_location || location)?.trim() || null,
      education_level: education_level?.trim() || null,
      skills: normalizeStringArray(skills),
      reference_url: reference_url?.trim() || null,
      description: description?.trim() || null,
    });

    notificationService
      .notifyAdmins({
        type: 'admin_request',
        title: `New Opportunity Request: ${created.academic_field}`,
        message: `${req.user.name || 'A student'} requested ${created.requested_type || 'opportunities'} in ${created.academic_field}.`,
        link: '/admin',
        metadata: { requestId: created.id },
      })
      .catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Opportunity request submitted. Administrators will review user demand.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Lists the authenticated user's own opportunity requests.
 * @route GET /api/requests/mine
 */
const getMyRequests = async (req, res, next) => {
  try {
    const items = await requestQueries.listRequestsByUser(req.user.id);
    res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createRequest,
  getMyRequests,
};
