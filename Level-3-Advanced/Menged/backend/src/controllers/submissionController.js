const submissionQueries = require('../queries/submissionQueries');
const opportunityQueries = require('../queries/opportunityQueries');
const notificationService = require('../services/notificationService');
const {
  isValidId,
  isValidEmail,
  normalizeDeadlineInput,
  normalizeStringArray,
  validateOpportunityPayload,
} = require('../utils/validators');

/**
 * Handles both public landing-page opportunity suggestions (optional auth)
 * and authenticated student/provider submissions into `opportunity_submissions` (Pending).
 */
const createSubmissionHandler = async (req, res, next, originOverride = null) => {
  try {
    const errors = validateOpportunityPayload(req.body, { isSubmission: true, isPartial: false });

    if (!req.user && req.body.submitter_email && !isValidEmail(req.body.submitter_email)) {
      errors.push('Submitter email must be a valid email address.');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed for opportunity submission.',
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
        message: 'Selected category does not exist or is inactive.',
      });
    }

    let origin = originOverride || 'public';
    if (req.user) {
      origin = req.user.role === 'opportunity_provider' ? 'provider' : 'user';
    }

    const orgName = (req.body.organization_name || req.body.organization).trim();

    const submission = await submissionQueries.createSubmission({
      submitted_by: req.user ? req.user.id : null,
      submitter_name: req.user ? req.user.name : req.body.submitter_name?.trim() || null,
      submitter_email: req.user ? req.user.email : req.body.submitter_email?.trim() || null,
      submission_origin: origin,
      organization_name: orgName,
      organization_logo: req.body.organization_logo?.trim() || null,
      title: req.body.title.trim(),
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
    });

    notificationService
      .notifyAdmins({
        type: 'admin_submission',
        title: `New Opportunity Submission: ${submission.title}`,
        message: `${submission.organization_name} (${origin}) submitted "${submission.title}" for review.`,
        link: '/admin',
        metadata: { submissionId: submission.id },
      })
      .catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Opportunity submitted for administrator review. It will appear publicly once approved.',
      data: submission,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Public landing-page suggestion endpoint (attaches req.user if logged in).
 * @route POST /api/submissions/suggest
 */
const submitPublicSuggestion = (req, res, next) => createSubmissionHandler(req, res, next, 'public');

/**
 * Authenticated student/provider opportunity submission endpoint.
 * @route POST /api/submissions
 */
const submitAuthenticatedOpportunity = (req, res, next) => createSubmissionHandler(req, res, next);

/**
 * Returns the logged-in user's submitted opportunities and review statuses.
 * @route GET /api/submissions/mine
 */
const getMySubmissions = async (req, res, next) => {
  try {
    const items = await submissionQueries.listSubmissionsByUser(req.user.id);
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
 * Allows the original submitter (student/provider) to edit their own Pending submission.
 * @route PUT /api/submissions/:id
 */
const editMyPendingSubmission = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid submission ID.' });
    }

    const errors = validateOpportunityPayload(req.body, { isSubmission: true, isPartial: true });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed for submission update.',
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
        return res.status(400).json({ success: false, message: 'Invalid category.' });
      }
    }

    const updated = await submissionQueries.updatePendingSubmission(id, req.user.id, {
      organization_name: (req.body.organization_name || req.body.organization)?.trim(),
      title: req.body.title?.trim(),
      category_id: resolvedCat ? resolvedCat.id : undefined,
      type: resolvedCat ? resolvedCat.name : undefined,
      field: req.body.field?.trim(),
      description: req.body.description?.trim(),
      eligibility: req.body.eligibility?.trim(),
      education_requirements: req.body.education_requirements?.trim(),
      required_skills:
        req.body.required_skills !== undefined ? normalizeStringArray(req.body.required_skills) : undefined,
      work_arrangement: req.body.work_arrangement,
      location: req.body.location?.trim(),
      deadline: req.body.deadline !== undefined ? normalizeDeadlineInput(req.body.deadline) : undefined,
      application_instructions: req.body.application_instructions?.trim(),
      source_url: req.body.source_url?.trim(),
      application_url: req.body.application_url?.trim(),
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Pending submission not found or cannot be edited after review.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Pending submission updated successfully.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  submitPublicSuggestion,
  submitAuthenticatedOpportunity,
  getMySubmissions,
  editMyPendingSubmission,
};
