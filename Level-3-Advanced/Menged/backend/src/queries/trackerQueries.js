const db = require('../config/db');

// -----------------------------------------------------------------------------
// SAVED OPPORTUNITIES
// -----------------------------------------------------------------------------

const listSavedOpportunities = async (userId, folderTag = null) => {
  const params = [userId];
  let folderSql = '';
  if (folderTag) {
    params.push(folderTag.trim());
    folderSql = `AND LOWER(s.folder_tag) = LOWER($2)`;
  }

  const result = await db.query(
    `SELECT
       s.id AS saved_id,
       s.folder_tag,
       s.created_at AS saved_at,
       o.*,
       (o.deadline IS NOT NULL AND o.deadline < CURRENT_DATE) AS is_expired
     FROM saved_opportunities s
     JOIN opportunities o ON o.id = s.opportunity_id
     WHERE s.user_id = $1 ${folderSql}
     ORDER BY s.created_at DESC;`,
    params
  );
  return result.rows;
};

const saveOpportunity = async (userId, opportunityId, folderTag = 'General') => {
  const result = await db.query(
    `INSERT INTO saved_opportunities (user_id, opportunity_id, folder_tag)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, opportunity_id)
     DO UPDATE SET folder_tag = EXCLUDED.folder_tag
     RETURNING *;`,
    [userId, opportunityId, folderTag.trim() || 'General']
  );
  return result.rows[0];
};

const removeSavedOpportunity = async (userId, opportunityId) => {
  const result = await db.query(
    `DELETE FROM saved_opportunities
     WHERE user_id = $1 AND opportunity_id = $2
     RETURNING id;`,
    [userId, opportunityId]
  );
  return result.rows[0] || null;
};

// -----------------------------------------------------------------------------
// APPLICATION TRACKER + STATUS HISTORY
// -----------------------------------------------------------------------------

const listApplicationsByUser = async (userId, statusFilter = null) => {
  const params = [userId];
  let statusSql = '';
  if (statusFilter) {
    params.push(statusFilter);
    statusSql = `AND a.status = $2`;
  }

  const result = await db.query(
    `SELECT
       a.*,
       o.title AS opportunity_title,
       o.organization,
       o.type,
       o.field,
       o.location,
       o.work_arrangement,
       o.deadline AS opportunity_deadline,
       o.application_url,
       COALESCE(
         (
           SELECT json_agg(
             json_build_object(
               'id', h.id,
               'previous_status', h.previous_status,
               'new_status', h.new_status,
               'note', h.note,
               'changed_at', h.changed_at
             )
             ORDER BY h.changed_at ASC
           )
           FROM application_status_history h
           WHERE h.application_id = a.id
         ),
         '[]'::json
       ) AS history
     FROM applications a
     JOIN opportunities o ON o.id = a.opportunity_id
     WHERE a.user_id = $1 ${statusSql}
     ORDER BY a.updated_at DESC;`,
    params
  );
  return result.rows;
};

const createOrUpdateApplication = async (userId, data) => {
  return db.withTransaction(async (client) => {
    const existingRes = await client.query(
      `SELECT * FROM applications WHERE user_id = $1 AND opportunity_id = $2 FOR UPDATE;`,
      [userId, data.opportunity_id]
    );

    const status = data.status || 'Interested';
    const appliedAt = data.applied_at || (status === 'Applied' ? new Date().toISOString().slice(0, 10) : null);

    if (existingRes.rows.length === 0) {
      const insertRes = await client.query(
        `INSERT INTO applications (user_id, opportunity_id, status, notes, applied_at, personal_deadline)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *;`,
        [
          userId,
          data.opportunity_id,
          status,
          data.notes || null,
          appliedAt,
          data.personal_deadline || null,
        ]
      );
      const app = insertRes.rows[0];

      await client.query(
        `INSERT INTO application_status_history (application_id, previous_status, new_status, note)
         VALUES ($1, NULL, $2, $3);`,
        [app.id, status, data.notes || 'Added to application tracker']
      );

      return app;
    }

    const prev = existingRes.rows[0];
    const nextStatus = data.status || prev.status;
    const updateRes = await client.query(
      `UPDATE applications
       SET
         status = $1,
         notes = COALESCE($2, notes),
         applied_at = COALESCE($3::DATE, applied_at),
         personal_deadline = COALESCE($4::DATE, personal_deadline),
         updated_at = NOW()
       WHERE id = $5
       RETURNING *;`,
      [
        nextStatus,
        data.notes ?? null,
        appliedAt,
        data.personal_deadline ?? null,
        prev.id,
      ]
    );

    if (nextStatus !== prev.status) {
      await client.query(
        `INSERT INTO application_status_history (application_id, previous_status, new_status, note)
         VALUES ($1, $2, $3, $4);`,
        [prev.id, prev.status, nextStatus, data.history_note || data.notes || null]
      );
    }

    return updateRes.rows[0];
  });
};

const updateApplicationById = async (applicationId, userId, data) => {
  return db.withTransaction(async (client) => {
    const prevRes = await client.query(
      `SELECT * FROM applications WHERE id = $1 AND user_id = $2 FOR UPDATE;`,
      [applicationId, userId]
    );
    if (prevRes.rows.length === 0) return null;
    const prev = prevRes.rows[0];

    const nextStatus = data.status || prev.status;
    const autoAppliedDate =
      data.applied_at !== undefined
        ? data.applied_at || null
        : nextStatus === 'Applied' && !prev.applied_at
        ? new Date().toISOString().slice(0, 10)
        : prev.applied_at;

    const updateRes = await client.query(
      `UPDATE applications
       SET
         status = $1,
         notes = CASE WHEN $2::BOOLEAN THEN $3 ELSE notes END,
         applied_at = $4::DATE,
         personal_deadline = CASE WHEN $5::BOOLEAN THEN $6::DATE ELSE personal_deadline END,
         updated_at = NOW()
       WHERE id = $7 AND user_id = $8
       RETURNING *;`,
      [
        nextStatus,
        data.notes !== undefined,
        data.notes ?? null,
        autoAppliedDate,
        data.personal_deadline !== undefined,
        data.personal_deadline || null,
        applicationId,
        userId,
      ]
    );

    if (nextStatus !== prev.status) {
      await client.query(
        `INSERT INTO application_status_history (application_id, previous_status, new_status, note)
         VALUES ($1, $2, $3, $4);`,
        [applicationId, prev.status, nextStatus, data.history_note || null]
      );
    }

    return updateRes.rows[0];
  });
};

const deleteApplicationById = async (applicationId, userId) => {
  const result = await db.query(
    `DELETE FROM applications WHERE id = $1 AND user_id = $2 RETURNING id;`,
    [applicationId, userId]
  );
  return result.rows[0] || null;
};

/**
 * Computes personal application analytics + time-perspective trends for a student's dashboard.
 * Range: '30d' | '90d' | 'all'
 */
const getUserApplicationAnalytics = async (userId, range = '90d') => {
  let dateCutoffSql = '';
  if (range === '30d') {
    dateCutoffSql = `AND h.changed_at >= NOW() - INTERVAL '30 days'`;
  } else if (range === '90d') {
    dateCutoffSql = `AND h.changed_at >= NOW() - INTERVAL '90 days'`;
  }

  const bucketExpr =
    range === '30d'
      ? `TO_CHAR(DATE_TRUNC('day', h.changed_at), 'YYYY-MM-DD')`
      : `TO_CHAR(DATE_TRUNC('month', h.changed_at), 'YYYY-MM')`;

  const [summaryRes, breakdownRes, timelineRes, categoryBreakdownRes] = await Promise.all([
    db.query(
      `SELECT
         COUNT(*)::INTEGER AS total_tracked,
         COUNT(*) FILTER (WHERE status IN ('Interested', 'Preparing'))::INTEGER AS preparing_count,
         COUNT(*) FILTER (WHERE status IN ('Applied', 'Assessment', 'Interview'))::INTEGER AS active_count,
         COUNT(*) FILTER (WHERE status = 'Applied')::INTEGER AS applied_count,
         COUNT(*) FILTER (WHERE status IN ('Assessment', 'Interview'))::INTEGER AS passed_stage_count,
         COUNT(*) FILTER (WHERE status = 'Accepted')::INTEGER AS accepted_count,
         COUNT(*) FILTER (WHERE status = 'Rejected')::INTEGER AS rejected_count,
         COUNT(*) FILTER (WHERE status = 'Withdrawn')::INTEGER AS withdrawn_count
       FROM applications
       WHERE user_id = $1;`,
      [userId]
    ),
    db.query(
      `SELECT status, COUNT(*)::INTEGER AS count
       FROM applications
       WHERE user_id = $1
       GROUP BY status
       ORDER BY count DESC;`,
      [userId]
    ),
    db.query(
      `SELECT
         ${bucketExpr} AS period,
         COUNT(*) FILTER (WHERE h.new_status IN ('Interested', 'Preparing'))::INTEGER AS preparing,
         COUNT(*) FILTER (WHERE h.new_status = 'Applied')::INTEGER AS applied,
         COUNT(*) FILTER (WHERE h.new_status IN ('Assessment', 'Interview'))::INTEGER AS passed_stages,
         COUNT(*) FILTER (WHERE h.new_status = 'Accepted')::INTEGER AS accepted,
         COUNT(*) FILTER (WHERE h.new_status IN ('Rejected', 'Withdrawn'))::INTEGER AS failed_or_withdrawn
       FROM application_status_history h
       JOIN applications a ON a.id = h.application_id
       WHERE a.user_id = $1 ${dateCutoffSql}
       GROUP BY 1
       ORDER BY 1 ASC;`,
      [userId]
    ),
    db.query(
      `SELECT o.type AS category, COUNT(*)::INTEGER AS count
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       WHERE a.user_id = $1
       GROUP BY o.type
       ORDER BY count DESC;`,
      [userId]
    ),
  ]);

  const summary = summaryRes.rows[0];
  const closedCount = summary.accepted_count + summary.rejected_count;
  summary.success_rate = closedCount > 0 ? Math.round((summary.accepted_count / closedCount) * 100) : 0;

  return {
    range,
    summary,
    status_breakdown: breakdownRes.rows,
    timeline: timelineRes.rows,
    by_category: categoryBreakdownRes.rows,
  };
};

module.exports = {
  listSavedOpportunities,
  saveOpportunity,
  removeSavedOpportunity,
  listApplicationsByUser,
  createOrUpdateApplication,
  updateApplicationById,
  deleteApplicationById,
  getUserApplicationAnalytics,
};
