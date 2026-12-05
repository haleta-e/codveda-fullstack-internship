const trackerQueries = require('../queries/trackerQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const notificationService = require('../services/notificationService');
const { isValidId, isValidDate, VALID_APPLICATION_STATUSES } = require('../utils/validators');

/**
 * Lists the authenticated user's tracked applications + timeline history.
 * @route GET /api/applications
 */
const getMyApplications = async (req, res, next) => {
  try {
    const status = req.query.status;
    if (status && !VALID_APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid application status. Allowed: ${VALID_APPLICATION_STATUSES.join(', ')}.`,
      });
    }

    const items = await trackerQueries.listApplicationsByUser(req.user.id, status || null);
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
 * Adds or updates an opportunity in the user's application tracker.
 * @route POST /api/applications
 */
const upsertApplication = async (req, res, next) => {
  try {
    const { opportunity_id, status, notes, applied_at, personal_deadline, history_note } = req.body;
    const errors = [];

    if (!isValidId(opportunity_id)) {
      errors.push('A valid opportunity_id is required.');
    }
    if (status && !VALID_APPLICATION_STATUSES.includes(status)) {
      errors.push(`Status must be one of: ${VALID_APPLICATION_STATUSES.join(', ')}.`);
    }
    if (applied_at && !isValidDate(applied_at)) {
      errors.push('applied_at must be in YYYY-MM-DD format.');
    }
    if (personal_deadline && !isValidDate(personal_deadline)) {
      errors.push('personal_deadline must be in YYYY-MM-DD format.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Application validation failed.',
        errors,
      });
    }

    const opp = await opportunityQueries.getOpportunityById(opportunity_id);
    if (!opp) {
      return res.status(404).json({
        success: false,
        message: 'Opportunity not found.',
      });
    }

    const application = await trackerQueries.createOrUpdateApplication(req.user.id, {
      opportunity_id: Number.parseInt(opportunity_id, 10),
      status: status || 'Interested',
      notes: notes ? String(notes).trim() : null,
      applied_at: applied_at || null,
      personal_deadline: personal_deadline || null,
      history_note: history_note ? String(history_note).trim() : null,
    });

    res.status(201).json({
      success: true,
      message: 'Application tracker updated.',
      data: application,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Updates status, notes, or dates for an owned application record and appends history.
 * @route PUT /api/applications/:id
 */
const updateApplication = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }

    const { status, notes, applied_at, personal_deadline, history_note } = req.body;
    const errors = [];

    if (status && !VALID_APPLICATION_STATUSES.includes(status)) {
      errors.push(`Status must be one of: ${VALID_APPLICATION_STATUSES.join(', ')}.`);
    }
    if (applied_at && !isValidDate(applied_at)) {
      errors.push('applied_at must be in YYYY-MM-DD format.');
    }
    if (personal_deadline && !isValidDate(personal_deadline)) {
      errors.push('personal_deadline must be in YYYY-MM-DD format.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors,
      });
    }

    const updated = await trackerQueries.updateApplicationById(id, req.user.id, {
      status,
      notes: notes !== undefined ? (notes ? String(notes).trim() : null) : undefined,
      applied_at,
      personal_deadline,
      history_note: history_note ? String(history_note).trim() : null,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Application record not found.',
      });
    }

    if (status) {
      notificationService
        .notifyUser({
          userId: req.user.id,
          type: 'application_update',
          title: `Application moved to ${updated.status}`,
          message: `Your application status for ${updated.opportunity_title || 'an opportunity'} is now "${updated.status}".`,
          link: '/applications',
          metadata: { applicationId: updated.id, status: updated.status },
        })
        .catch(() => {});
    }

    res.status(200).json({
      success: true,
      message: 'Application updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Removes an owned application record.
 * @route DELETE /api/applications/:id
 */
const deleteApplication = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID.' });
    }

    const deleted = await trackerQueries.deleteApplicationById(id, req.user.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Application record not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Application removed from tracker.',
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Returns user application summary, status counts, category breakdown, and time-perspective trend.
 * @route GET /api/applications/analytics?range=30d|90d|all
 */
const getMyApplicationAnalytics = async (req, res, next) => {
  try {
    const allowedRanges = ['30d', '90d', 'all'];
    const range = allowedRanges.includes(req.query.range) ? req.query.range : '90d';
    const analytics = await trackerQueries.getUserApplicationAnalytics(req.user.id, range);
    res.status(200).json({
      success: true,
      data: analytics,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMyApplications,
  upsertApplication,
  updateApplication,
  deleteApplication,
  getMyApplicationAnalytics,
};
