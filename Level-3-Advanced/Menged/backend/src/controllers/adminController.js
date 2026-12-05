const adminQueries = require('../queries/adminQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const submissionQueries = require('../queries/submissionQueries');
const requestQueries = require('../queries/requestQueries');
const notificationService = require('../services/notificationService');
const cache = require('../utils/cache');
const { isValidId, VALID_ROLES, VALID_REQUEST_STATUSES } = require('../utils/validators');

/**
 * Admin Dashboard Overview metrics and chart datasets.
 * @route GET /api/admin/overview
 */
const getOverview = async (req, res, next) => {
  try {
    const overview = await adminQueries.getAdminOverview();
    res.status(200).json({
      success: true,
      data: overview,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Admin opportunity listing (includes draft, archived, and expired listings).
 * @route GET /api/admin/opportunities
 */
const listOpportunitiesForAdmin = async (req, res, next) => {
  try {
    const result = await opportunityQueries.listOpportunities(req.query, {
      includeUnpublished: true,
    });
    res.status(200).json({
      success: true,
      count: result.items.length,
      pagination: result.pagination,
      data: result.items,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Archives all past-deadline published opportunities.
 * @route POST /api/admin/opportunities/archive-expired
 */
const archiveExpired = async (req, res, next) => {
  try {
    const archived = await opportunityQueries.archiveExpiredOpportunities();
    res.status(200).json({
      success: true,
      message: `Archived ${archived.length} expired opportunity listing(s).`,
      data: archived,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Lists community and automated submissions for admin review.
 * @route GET /api/admin/submissions
 */
const listSubmissions = async (req, res, next) => {
  try {
    const result = await submissionQueries.listAllSubmissions(req.query);
    res.status(200).json({
      success: true,
      count: result.items.length,
      pagination: result.pagination,
      data: result.items,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Approves a submission and publishes it to `opportunities`.
 * @route PUT /api/admin/submissions/:id/approve
 */
const approveSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid submission ID.' });
    }

    const result = await submissionQueries.approveSubmission(id, req.user.id, {
      is_featured: Boolean(req.body?.is_featured),
      admin_notes: req.body?.admin_notes || null,
    });

    if (result.notFound) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }
    if (result.alreadyApproved) {
      return res.status(409).json({
        success: false,
        message: 'This submission has already been approved and published.',
      });
    }

    cache.invalidatePrefix('opp:');
    cache.invalidatePrefix('cat:');

    const sub = result.submission;
    const opp = result.opportunity;
    if (sub?.submitted_by) {
      notificationService
        .notifyUser({
          userId: sub.submitted_by,
          type: 'submission_update',
          title: `Submission Approved: ${sub.title}`,
          message: `Your submission "${sub.title}" has been approved and published!`,
          link: opp?.id ? `/opportunities/${opp.id}` : '/submissions',
          metadata: { submissionId: sub.id, opportunityId: opp?.id, status: 'Approved' },
        })
        .catch(() => {});
    }
    if (opp) {
      notificationService.notifyNewOpportunity(opp).catch(() => {});
    }

    res.status(200).json({
      success: true,
      message: 'Submission approved and published to the opportunity directory.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Rejects a submission with feedback.
 * @route PUT /api/admin/submissions/:id/reject
 */
const rejectSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid submission ID.' });
    }

    const rejectionReason = req.body?.rejection_reason?.trim();
    if (!rejectionReason) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a rejection_reason so the submitter receives clear feedback.',
      });
    }

    const updated = await submissionQueries.rejectSubmission(id, req.user.id, {
      rejection_reason: rejectionReason,
      admin_notes: req.body?.admin_notes || null,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Submission not found.' });
    }

    if (updated.submitted_by) {
      notificationService
        .notifyUser({
          userId: updated.submitted_by,
          type: 'submission_update',
          title: `Submission Rejected: ${updated.title}`,
          message: `Your submission "${updated.title}" was not approved. Reason: ${rejectionReason}`,
          link: '/submissions',
          metadata: { submissionId: updated.id, status: 'Rejected' },
        })
        .catch(() => {});
    }

    res.status(200).json({
      success: true,
      message: 'Submission rejected.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Bulk approves or rejects selected submissions in one request.
 * @route POST /api/admin/submissions/bulk-review
 */
const bulkReviewSubmissions = async (req, res, next) => {
  try {
    const { ids, action, rejection_reason } = req.body;
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every(isValidId)) {
      return res.status(400).json({
        success: false,
        message: 'Provide a non-empty array of valid submission IDs.',
      });
    }
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action must be "approve" or "reject".',
      });
    }

    const processed = await submissionQueries.bulkReviewSubmissions(
      ids,
      action,
      req.user.id,
      rejection_reason
    );

    res.status(200).json({
      success: true,
      message: `Bulk ${action} completed for ${processed.length} submission(s).`,
      data: processed,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Lists registered users with search and demographic filters.
 * @route GET /api/admin/users
 */
const listUsers = async (req, res, next) => {
  try {
    const result = await adminQueries.listUsersForAdmin(req.query);
    res.status(200).json({
      success: true,
      count: result.items.length,
      pagination: result.pagination,
      data: result.items,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Updates a user's role or active status (prevents admin from deactivating/demoting self).
 * @route PUT /api/admin/users/:id
 */
const updateUserAccount = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }

    const targetId = Number.parseInt(id, 10);
    const { role, is_active } = req.body;

    if (role && !VALID_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Role must be one of: ${VALID_ROLES.join(', ')}.`,
      });
    }

    if (targetId === req.user.id && (is_active === false || (role && role !== 'admin'))) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate or demote your own administrator account.',
      });
    }

    const updated = await adminQueries.updateUserAccountByAdmin(targetId, { role, is_active });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.status(200).json({
      success: true,
      message: 'User account updated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

const deleteUserAccount = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID.' });
    }
    const targetId = Number.parseInt(id, 10);
    if (targetId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own administrator account.',
      });
    }
    const deleted = await adminQueries.deleteUserByAdmin(targetId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.status(200).json({ success: true, message: `User ${deleted.email} deleted.` });
  } catch (err) {
    next(err);
  }
};

/**
 * Lists all user opportunity requests alongside demand insights.
 * @route GET /api/admin/requests
 */
const listRequests = async (req, res, next) => {
  try {
    const result = await requestQueries.listAllRequestsForAdmin(req.query);
    res.status(200).json({
      success: true,
      count: result.items.length,
      pagination: result.pagination,
      insights: result.insights,
      data: result.items,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Updates the status of a user opportunity request.
 * @route PUT /api/admin/requests/:id
 */
const updateRequestStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid request ID.' });
    }

    const { status, admin_notes } = req.body;
    if (!VALID_REQUEST_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${VALID_REQUEST_STATUSES.join(', ')}.`,
      });
    }

    const updated = await requestQueries.updateRequestStatus(id, status, admin_notes || null);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Opportunity request not found.' });
    }

    if (updated.user_id) {
      notificationService
        .notifyUser({
          userId: updated.user_id,
          type: 'request_update',
          title: `Request Updated: ${updated.status}`,
          message: `Your opportunity request for "${updated.academic_field}" is now "${updated.status}".`,
          link: '/submissions',
          metadata: { requestId: updated.id, status: updated.status },
        })
        .catch(() => {});
    }

    res.status(200).json({
      success: true,
      message: 'Opportunity request updated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Category CRUD endpoints for Admin.
 */
const listCategoriesAdmin = async (req, res, next) => {
  try {
    const categories = await opportunityQueries.listCategoriesWithCounts(true);
    res.status(200).json({ success: true, count: categories.length, data: categories });
  } catch (err) {
    next(err);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, slug, description, icon } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }
    const generatedSlug =
      slug?.trim().toLowerCase() ||
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

    const created = await adminQueries.createCategory({
      name,
      slug: generatedSlug,
      description,
      icon,
    });
    res.status(201).json({ success: true, message: 'Category created.', data: created });
  } catch (err) {
    next(err);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }
    const updated = await adminQueries.updateCategory(id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    res.status(200).json({ success: true, message: 'Category updated.', data: updated });
  } catch (err) {
    next(err);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid category ID.' });
    }
    const deleted = await adminQueries.deleteCategory(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    res.status(200).json({ success: true, message: 'Category deleted.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getOverview,
  listOpportunitiesForAdmin,
  archiveExpired,
  listSubmissions,
  approveSubmission,
  rejectSubmission,
  bulkReviewSubmissions,
  listUsers,
  updateUserAccount,
  deleteUserAccount,
  listRequests,
  updateRequestStatus,
  listCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
};
