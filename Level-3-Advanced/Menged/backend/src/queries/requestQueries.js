const db = require('../config/db');
const { parsePagination } = require('../utils/queryHelpers');

/**
 * Creates a user opportunity request.
 */
const createOpportunityRequest = async (userId, data) => {
  const result = await db.query(
    `INSERT INTO opportunity_requests (
       user_id, category_id, requested_type, preferred_type, academic_field,
       organization, location, preferred_location, education_level, skills,
       reference_url, description, status, decision
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'Open', 'pending')
     RETURNING *;`,
    [
      userId,
      data.category_id || null,
      data.requested_type || null,
      data.preferred_type || data.requested_type || null,
      data.academic_field,
      data.organization || null,
      data.location || null,
      data.preferred_location || data.location || null,
      data.education_level || null,
      data.skills || [],
      data.reference_url || null,
      data.description || null,
    ]
  );
  return result.rows[0];
};

/**
 * Lists requests submitted by a single user.
 */
const listRequestsByUser = async (userId) => {
  const result = await db.query(
    `SELECT r.*, c.name AS category_name
     FROM opportunity_requests r
     LEFT JOIN categories c ON c.id = r.category_id
     WHERE r.user_id = $1
     ORDER BY r.created_at DESC;`,
    [userId]
  );
  return result.rows;
};

/**
 * Lists all opportunity requests for admin review + aggregated demand insights.
 */
const listAllRequestsForAdmin = async (query) => {
  const { page, limit, offset } = parsePagination(query, 20, 100);
  const params = [];
  const conditions = [];

  if (query.status) {
    params.push(query.status);
    conditions.push(`r.status = $${params.length}`);
  }
  if (query.category_id) {
    params.push(Number.parseInt(query.category_id, 10));
    conditions.push(`r.category_id = $${params.length}`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRes, itemsRes, topCategoriesRes, topFieldsRes] = await Promise.all([
    db.query(`SELECT COUNT(*)::INTEGER AS total FROM opportunity_requests r ${whereSql};`, params),
    db.query(
      `SELECT r.*, c.name AS category_name, u.name AS user_name, u.email AS user_email
       FROM opportunity_requests r
       LEFT JOIN categories c ON c.id = r.category_id
       JOIN users u ON u.id = r.user_id
       ${whereSql}
       ORDER BY r.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2};`,
      [...params, limit, offset]
    ),
    db.query(
      `SELECT COALESCE(c.name, r.requested_type, 'Unspecified') AS category, COUNT(*)::INTEGER AS count
       FROM opportunity_requests r
       LEFT JOIN categories c ON c.id = r.category_id
       GROUP BY 1
       ORDER BY count DESC
       LIMIT 8;`
    ),
    db.query(
      `SELECT academic_field AS field, COUNT(*)::INTEGER AS count
       FROM opportunity_requests
       GROUP BY academic_field
       ORDER BY count DESC
       LIMIT 8;`
    ),
  ]);

  const total = countRes.rows[0]?.total || 0;
  return {
    items: itemsRes.rows,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    insights: {
      top_categories: topCategoriesRes.rows,
      top_fields: topFieldsRes.rows,
    },
  };
};

/**
 * Updates request status and optional admin notes.
 */
const updateRequestStatus = async (requestId, status, adminNotes = null) => {
  const result = await db.query(
    `UPDATE opportunity_requests
     SET
       status = $1,
       admin_notes = COALESCE($2, admin_notes),
       updated_at = NOW()
     WHERE id = $3
     RETURNING *;`,
    [status, adminNotes, requestId]
  );
  return result.rows[0] || null;
};

const getRequestById = async (requestId) => {
  const result = await db.query(
    `SELECT r.*, c.name AS category_name, u.name AS user_name, u.email AS user_email
     FROM opportunity_requests r
     LEFT JOIN categories c ON c.id = r.category_id
     JOIN users u ON u.id = r.user_id
     WHERE r.id = $1;`,
    [requestId]
  );
  return result.rows[0] || null;
};

const decideOpportunityRequest = async (
  requestId,
  { status, decision, decision_reason = null, published_opportunity_id = null, reviewed_by, admin_notes = null }
) => {
  const result = await db.query(
    `UPDATE opportunity_requests
     SET
       status = $1,
       decision = $2,
       decision_reason = $3,
       published_opportunity_id = COALESCE($4, published_opportunity_id),
       reviewed_by = $5,
       reviewed_at = NOW(),
       admin_notes = COALESCE($6, admin_notes),
       updated_at = NOW()
     WHERE id = $7
     RETURNING *;`,
    [status, decision, decision_reason, published_opportunity_id, reviewed_by, admin_notes, requestId]
  );
  return result.rows[0] || null;
};

module.exports = {
  createOpportunityRequest,
  listRequestsByUser,
  listAllRequestsForAdmin,
  updateRequestStatus,
  getRequestById,
  decideOpportunityRequest,
};
