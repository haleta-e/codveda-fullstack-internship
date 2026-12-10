const adminQueries = require('../queries/adminQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const submissionQueries = require('../queries/submissionQueries');
const requestQueries = require('../queries/requestQueries');
const notificationService = require('../services/notificationService');
const cache = require('../utils/cache');
const {
  isValidId,
  normalizeDeadlineInput,
  normalizeStringArray,
  validateOpportunityPayload,
  VALID_ROLES,
  VALID_REQUEST_STATUSES,
} = require('../utils/validators');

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
    const { role, is_active, reason } = req.body;

    if (role !== undefined) {
      return res.status(403).json({
        success: false,
        message: 'Administrators do not have permission to edit user roles.',
      });
    }

    if (targetId === req.user.id && is_active === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own administrator account.',
      });
    }

    if (is_active === false && (!reason || !String(reason).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please select or enter a reason for deactivating this user account.',
      });
    }

    const cleanReason = reason ? String(reason).trim() : null;
    const updated = await adminQueries.updateUserAccountByAdmin(targetId, {
      is_active,
      status_reason: cleanReason,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    notificationService
      .notifyUser({
        userId: targetId,
        type: 'account_status',
        title: updated.is_active ? 'Account Reactivated' : 'Account Deactivated',
        message: updated.is_active
          ? 'Your Menged account has been reactivated by an administrator.'
          : `Your account was deactivated. Reason: ${cleanReason}`,
        link: '/profile',
        metadata: { is_active: updated.is_active, reason: cleanReason },
      })
      .catch(() => {});

    adminQueries
      .logAdminActivity({
        adminId: req.user.id,
        action: is_active === false ? 'deactivate_user' : 'activate_user',
        targetType: 'user',
        targetId,
        details: `Updated account status for ${updated.email} (active=${updated.is_active})`,
        reason: cleanReason,
      })
      .catch(() => {});

    res.status(200).json({
      success: true,
      message: 'User account updated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

const VALID_DELETE_CRITERIA = [
  'Duplicate Account',
  'Fake / Spam Account',
  'Policy Violation',
  'User Requested Deletion',
  'Inactive Test Account',
];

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

    const target = await adminQueries.getUserByIdForAdmin(targetId);
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if (target.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Administrator accounts cannot be deleted.',
      });
    }
    if (target.is_active) {
      return res.status(400).json({
        success: false,
        message: 'Criteria not met: You must deactivate the user with a recorded reason before permanent deletion.',
      });
    }

    const { criteria, reason } = req.body || {};
    const combinedReason = [criteria, reason].filter((x) => x && String(x).trim()).join(' — ');
    if (!criteria || !VALID_DELETE_CRITERIA.includes(criteria)) {
      return res.status(400).json({
        success: false,
        message: `Select a valid deletion criteria: ${VALID_DELETE_CRITERIA.join(', ')}.`,
      });
    }

    const deleted = await adminQueries.deleteUserByAdmin(targetId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    adminQueries
      .logAdminActivity({
        adminId: req.user.id,
        action: 'delete_user',
        targetType: 'user',
        targetId,
        details: `Deleted deactivated user ${deleted.email}`,
        reason: combinedReason,
      })
      .catch(() => {});
    res.status(200).json({ success: true, message: `User ${deleted.email} deleted (${criteria}).` });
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

const decideRequest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid request ID.' });
    }
    const existing = await requestQueries.getRequestById(Number(id));
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Opportunity request not found.' });
    }

    const { decision, reason, admin_notes, opportunity } = req.body;
    if (!['published', 'rejected'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be "published" or "rejected".',
      });
    }

    if (decision === 'rejected') {
      const cleanReason = String(reason || admin_notes || '').trim();
      if (!cleanReason) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a reason for rejecting this request.',
        });
      }
      const updated = await requestQueries.decideOpportunityRequest(existing.id, {
        status: 'Closed',
        decision: 'rejected',
        decision_reason: cleanReason,
        reviewed_by: req.user.id,
        admin_notes: cleanReason,
      });

      adminQueries
        .logAdminActivity({
          adminId: req.user.id,
          action: 'reject_request',
          targetType: 'opportunity_request',
          targetId: existing.id,
          details: `Rejected request for ${existing.academic_field} (${existing.requested_type || 'Any'})`,
          reason: cleanReason,
        })
        .catch(() => {});

      if (existing.user_id) {
        notificationService
          .notifyUser({
            userId: existing.user_id,
            type: 'request_update',
            title: `Request Rejected: ${existing.academic_field}`,
            message: `Your opportunity request was not published. Reason: ${cleanReason}`,
            link: '/submissions',
            metadata: { requestId: existing.id, decision: 'rejected' },
          })
          .catch(() => {});
      }

      return res.status(200).json({
        success: true,
        message: 'Request rejected and reason recorded.',
        data: updated,
      });
    }

    // Publish to Opportunities
    const oppInput = opportunity || {};
    const resolvedCat = await opportunityQueries.resolveCategory({
      category_id: oppInput.category_id || existing.category_id,
      type: oppInput.type || existing.preferred_type || existing.requested_type || 'Internships',
    });

    const createdOpp = await opportunityQueries.createOpportunity({
      title: String(oppInput.title || `${existing.academic_field} ${resolvedCat?.name || 'Opportunity'}`).trim(),
      organization: String(oppInput.organization || existing.organization || 'Menged Curated Partner').trim(),
      category_id: resolvedCat ? resolvedCat.id : existing.category_id,
      type: resolvedCat ? resolvedCat.name : existing.preferred_type || existing.requested_type || 'Internships',
      field: String(oppInput.field || existing.academic_field).trim(),
      description: String(
        oppInput.description ||
          existing.description ||
          `Curated opportunity fulfilling student request in ${existing.academic_field}.`
      ).trim(),
      eligibility: oppInput.eligibility || existing.education_level || null,
      education_requirements: existing.education_level || null,
      required_skills: Array.isArray(oppInput.required_skills)
        ? oppInput.required_skills
        : existing.skills || [],
      work_arrangement: oppInput.work_arrangement || 'Hybrid',
      location: String(oppInput.location || existing.preferred_location || existing.location || 'Ethiopia / Remote').trim(),
      deadline: oppInput.deadline || null,
      application_instructions: oppInput.application_instructions || 'Apply via the official portal link.',
      source_url: oppInput.source_url || existing.reference_url || 'https://www.linkedin.com/jobs/',
      application_url: oppInput.application_url || existing.reference_url || 'https://www.linkedin.com/jobs/',
      publication_status: 'published',
      source_type: 'admin',
      is_featured: Boolean(oppInput.is_featured),
      created_by: req.user.id,
    });

    cache.invalidatePrefix('opp:');

    const updated = await requestQueries.decideOpportunityRequest(existing.id, {
      status: 'Fulfilled',
      decision: 'published',
      decision_reason: reason || 'Published to live opportunities.',
      published_opportunity_id: createdOpp.id,
      reviewed_by: req.user.id,
      admin_notes: admin_notes || `Published as Opportunity #${createdOpp.id}`,
    });

    adminQueries
      .logAdminActivity({
        adminId: req.user.id,
        action: 'publish_request',
        targetType: 'opportunity_request',
        targetId: existing.id,
        details: `Published request #${existing.id} as Opportunity #${createdOpp.id} (${createdOpp.title})`,
        reason: reason || null,
      })
      .catch(() => {});

    if (existing.user_id) {
      notificationService
        .notifyUser({
          userId: existing.user_id,
          type: 'request_update',
          title: `Request Published: ${createdOpp.title}`,
          message: `Great news! Your requested opportunity "${createdOpp.title}" is now live.`,
          link: `/opportunities/${createdOpp.id}`,
          metadata: { requestId: existing.id, opportunityId: createdOpp.id, decision: 'published' },
        })
        .catch(() => {});
    }

    notificationService.notifyMatchingStudentsForOpportunity(createdOpp).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Request approved and published to Opportunities.',
      data: { request: updated, opportunity: createdOpp },
    });
  } catch (err) {
    next(err);
  }
};

const bulkCreateOpportunities = async (req, res, next) => {
  try {
    const items = req.body?.opportunities;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Provide a non-empty opportunities array.',
      });
    }
    if (items.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'You can import up to 100 opportunities per batch.',
      });
    }

    const created = [];
    const errors = [];

    for (let idx = 0; idx < items.length; idx += 1) {
      const raw = items[idx] || {};
      const itemErrors = validateOpportunityPayload(raw);
      if (itemErrors.length > 0) {
        errors.push({ index: idx + 1, title: raw.title || `Row ${idx + 1}`, errors: itemErrors });
        continue;
      }

      const category = await opportunityQueries.resolveCategory({
        category_id: raw.category_id,
        type: raw.type,
      });
      if (!category) {
        errors.push({
          index: idx + 1,
          title: raw.title || `Row ${idx + 1}`,
          errors: ['Invalid or inactive category/type.'],
        });
        continue;
      }

      const opp = await opportunityQueries.createOpportunity({
        title: String(raw.title).trim(),
        organization: String(raw.organization).trim(),
        organization_logo: raw.organization_logo?.trim() || null,
        category_id: category.id,
        type: category.name,
        field: raw.field?.trim() || null,
        description: String(raw.description).trim(),
        eligibility: raw.eligibility?.trim() || null,
        education_requirements: raw.education_requirements?.trim() || null,
        required_skills: normalizeStringArray(raw.required_skills),
        work_arrangement: raw.work_arrangement || 'Unspecified',
        location: raw.location?.trim() || null,
        deadline: normalizeDeadlineInput(raw.deadline),
        application_instructions: raw.application_instructions?.trim() || null,
        source_url: raw.source_url?.trim() || raw.application_url?.trim() || null,
        application_url: raw.application_url?.trim() || null,
        is_featured: Boolean(raw.is_featured),
        publication_status: raw.publication_status || 'published',
        source_type: 'admin',
        created_by: req.user.id,
      });
      created.push(opp);
    }

    if (created.length > 0) {
      cache.invalidatePrefix('opp:');
      adminQueries
        .logAdminActivity({
          adminId: req.user.id,
          action: 'bulk_create_opportunities',
          targetType: 'opportunity',
          details: `Bulk published ${created.length} opportunities (${errors.length} skipped)`,
        })
        .catch(() => {});
    }

    res.status(created.length > 0 ? 201 : 400).json({
      success: created.length > 0,
      message: `Published ${created.length} opportunity(ies)${errors.length ? `, ${errors.length} failed validation` : ''}.`,
      data: { createdCount: created.length, failedCount: errors.length, created, errors },
    });
  } catch (err) {
    next(err);
  }
};

const getActivityLogs = async (req, res, next) => {
  try {
    const result = await adminQueries.listAdminActivityLogs(req.query);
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

module.exports = {
  getOverview,
  listOpportunitiesForAdmin,
  bulkCreateOpportunities,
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
  decideRequest,
  getActivityLogs,
  listCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
};
