const db = require('../config/db');
const { parsePagination } = require('../utils/queryHelpers');

/**
 * Creates a new opportunity submission (from landing page, student, provider, or automated feed).
 */
const createSubmission = async (data) => {
  const result = await db.query(
    `INSERT INTO opportunity_submissions (
       submitted_by, submitter_name, submitter_email, submission_origin,
       collection_source_id, organization_name, organization_logo, title,
       category_id, type, field, description, eligibility,
       education_requirements, required_skills, work_arrangement, location,
       deadline, application_instructions, source_url, application_url, status
     ) VALUES (
       $1, $2, $3, $4,
       $5, $6, $7, $8,
       $9, $10, $11, $12, $13,
       $14, $15, $16, $17,
       $18, $19, $20, $21, 'Pending'
     )
     RETURNING *;`,
    [
      data.submitted_by || null,
      data.submitter_name || null,
      data.submitter_email || null,
      data.submission_origin || 'user',
      data.collection_source_id || null,
      data.organization_name,
      data.organization_logo || null,
      data.title,
      data.category_id,
      data.type,
      data.field || null,
      data.description,
      data.eligibility || null,
      data.education_requirements || null,
      data.required_skills || [],
      data.work_arrangement || 'Unspecified',
      data.location || null,
      data.deadline || null,
      data.application_instructions || null,
      data.source_url || null,
      data.application_url || null,
    ]
  );
  return result.rows[0];
};

/**
 * Lists submissions made by a specific authenticated user.
 */
const listSubmissionsByUser = async (userId) => {
  const result = await db.query(
    `SELECT s.*, o.publication_status AS published_status
     FROM opportunity_submissions s
     LEFT JOIN opportunities o ON o.id = s.published_opportunity_id
     WHERE s.submitted_by = $1
     ORDER BY s.created_at DESC;`,
    [userId]
  );
  return result.rows;
};

/**
 * Lists all submissions for admin review with optional status/origin filters & pagination.
 */
const listAllSubmissions = async (query) => {
  const { page, limit, offset } = parsePagination(query, 20, 100);
  const params = [];
  const conditions = [];

  if (query.status) {
    params.push(query.status);
    conditions.push(`s.status = $${params.length}`);
  }
  if (query.origin) {
    params.push(query.origin);
    conditions.push(`s.submission_origin = $${params.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await db.query(
    `SELECT COUNT(*)::INTEGER AS total FROM opportunity_submissions s ${whereSql};`,
    params
  );
  const total = countRes.rows[0]?.total || 0;

  const dataRes = await db.query(
    `SELECT
       s.*,
       u.name AS submitted_by_name,
       u.email AS submitted_by_email,
       u.role AS submitted_by_role,
       r.name AS reviewed_by_name,
       cs.name AS collection_source_name
     FROM opportunity_submissions s
     LEFT JOIN users u ON u.id = s.submitted_by
     LEFT JOIN users r ON r.id = s.reviewed_by
     LEFT JOIN collection_sources cs ON cs.id = s.collection_source_id
     ${whereSql}
     ORDER BY
       CASE WHEN s.status = 'Pending' THEN 0 ELSE 1 END,
       s.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2};`,
    [...params, limit, offset]
  );

  return {
    items: dataRes.rows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

/**
 * Allows an opportunity_provider (or submitter) to edit their own Pending submission.
 */
const updatePendingSubmission = async (id, userId, data) => {
  const result = await db.query(
    `UPDATE opportunity_submissions
     SET
       organization_name        = COALESCE($1, organization_name),
       title                    = COALESCE($2, title),
       category_id              = COALESCE($3, category_id),
       type                     = COALESCE($4, type),
       field                    = COALESCE($5, field),
       description              = COALESCE($6, description),
       eligibility              = COALESCE($7, eligibility),
       education_requirements   = COALESCE($8, education_requirements),
       required_skills          = COALESCE($9, required_skills),
       work_arrangement         = COALESCE($10, work_arrangement),
       location                 = COALESCE($11, location),
       deadline                 = COALESCE($12::DATE, deadline),
       application_instructions = COALESCE($13, application_instructions),
       source_url               = COALESCE($14, source_url),
       application_url          = COALESCE($15, application_url),
       updated_at               = NOW()
     WHERE id = $16 AND submitted_by = $17 AND status = 'Pending'
     RETURNING *;`,
    [
      data.organization_name ?? null,
      data.title ?? null,
      data.category_id ?? null,
      data.type ?? null,
      data.field ?? null,
      data.description ?? null,
      data.eligibility ?? null,
      data.education_requirements ?? null,
      data.required_skills ?? null,
      data.work_arrangement ?? null,
      data.location ?? null,
      data.deadline || null,
      data.application_instructions ?? null,
      data.source_url ?? null,
      data.application_url ?? null,
      id,
      userId,
    ]
  );
  return result.rows[0] || null;
};

/**
 * Atomically approves a submission: inserts into `opportunities` (if not already published)
 * and updates `opportunity_submissions.status = 'Approved'` with `published_opportunity_id`.
 */
const approveSubmission = async (submissionId, adminId, { is_featured = false, admin_notes = null } = {}) => {
  return db.withTransaction(async (client) => {
    const subRes = await client.query(
      `SELECT * FROM opportunity_submissions WHERE id = $1 FOR UPDATE;`,
      [submissionId]
    );
    if (subRes.rows.length === 0) {
      return { notFound: true };
    }

    const sub = subRes.rows[0];
    if (sub.status === 'Approved' && sub.published_opportunity_id) {
      return { alreadyApproved: true, submission: sub };
    }

    const sourceType = sub.submission_origin === 'automated' ? 'automated' : 'user_submission';

    const oppRes = await client.query(
      `INSERT INTO opportunities (
         title, organization, organization_logo, category_id, type, field,
         description, eligibility, education_requirements, required_skills,
         work_arrangement, location, deadline, application_instructions,
         source_url, application_url, is_featured, publication_status,
         source_type, created_by
       ) VALUES (
         $1, $2, $3, $4, $5, $6,
         $7, $8, $9, $10,
         $11, $12, $13, $14,
         $15, $16, $17, 'published',
         $18, $19
       )
       RETURNING *;`,
      [
        sub.title,
        sub.organization_name,
        sub.organization_logo,
        sub.category_id,
        sub.type,
        sub.field,
        sub.description,
        sub.eligibility,
        sub.education_requirements,
        sub.required_skills,
        sub.work_arrangement,
        sub.location,
        sub.deadline,
        sub.application_instructions,
        sub.source_url,
        sub.application_url,
        Boolean(is_featured),
        sourceType,
        sub.submitted_by || adminId,
      ]
    );

    const opportunity = oppRes.rows[0];

    const updatedSubRes = await client.query(
      `UPDATE opportunity_submissions
       SET
         status = 'Approved',
         admin_notes = COALESCE($1, admin_notes),
         rejection_reason = NULL,
         reviewed_by = $2,
         reviewed_at = NOW(),
         published_opportunity_id = $3,
         updated_at = NOW()
       WHERE id = $4
       RETURNING *;`,
      [admin_notes, adminId, opportunity.id, submissionId]
    );

    return {
      submission: updatedSubRes.rows[0],
      opportunity,
    };
  });
};

/**
 * Rejects a submission with optional feedback reason.
 */
const rejectSubmission = async (submissionId, adminId, { rejection_reason, admin_notes = null }) => {
  const result = await db.query(
    `UPDATE opportunity_submissions
     SET
       status = 'Rejected',
       rejection_reason = $1,
       admin_notes = COALESCE($2, admin_notes),
       reviewed_by = $3,
       reviewed_at = NOW(),
       updated_at = NOW()
     WHERE id = $4
     RETURNING *;`,
    [rejection_reason, admin_notes, adminId, submissionId]
  );
  return result.rows[0] || null;
};

/**
 * Batch approves or rejects multiple pending submissions in a single action (saves admin time).
 */
const bulkReviewSubmissions = async (ids, action, adminId, reason = null) => {
  const results = [];
  for (const id of ids) {
    if (action === 'approve') {
      const res = await approveSubmission(id, adminId);
      if (!res.notFound) results.push(res.submission);
    } else if (action === 'reject') {
      const res = await rejectSubmission(id, adminId, {
        rejection_reason: reason || 'Rejected during bulk review.',
      });
      if (res) results.push(res);
    }
  }
  return results;
};

module.exports = {
  createSubmission,
  listSubmissionsByUser,
  listAllSubmissions,
  updatePendingSubmission,
  approveSubmission,
  rejectSubmission,
  bulkReviewSubmissions,
};
