const db = require('../config/db');
const { parsePagination } = require('../utils/queryHelpers');

/**
 * Aggregated Admin Dashboard Overview & Insights (for Recharts visualizations).
 */
const getAdminOverview = async () => {
  const [
    countsRes,
    usersByRoleRes,
    usersByFieldRes,
    usersByUniversityRes,
    oppsByCategoryRes,
    topRequestsRes,
  ] = await Promise.all([
    db.query(
      `SELECT
         (SELECT COUNT(*)::INTEGER FROM opportunities WHERE publication_status = 'published' AND (deadline IS NULL OR deadline >= CURRENT_DATE)) AS active_published_opportunities,
         (SELECT COUNT(*)::INTEGER FROM opportunities WHERE deadline IS NOT NULL AND deadline < CURRENT_DATE) AS expired_opportunities,
         (SELECT COUNT(*)::INTEGER FROM opportunities WHERE publication_status = 'archived') AS archived_opportunities,
         (SELECT COUNT(*)::INTEGER FROM opportunity_submissions WHERE status = 'Pending') AS pending_submissions,
         (SELECT COUNT(*)::INTEGER FROM users) AS total_users,
         (SELECT COUNT(*)::INTEGER FROM opportunity_requests WHERE status IN ('Open', 'In Review')) AS open_requests,
         (SELECT COUNT(*)::INTEGER FROM collection_sources WHERE is_active = TRUE) AS active_sources;`
    ),
    db.query(
      `SELECT role, COUNT(*)::INTEGER AS count FROM users GROUP BY role ORDER BY count DESC;`
    ),
    db.query(
      `SELECT COALESCE(NULLIF(TRIM(academic_field), ''), 'Not Specified') AS field, COUNT(*)::INTEGER AS count
       FROM user_profiles
       GROUP BY 1
       ORDER BY count DESC
       LIMIT 8;`
    ),
    db.query(
      `SELECT COALESCE(NULLIF(TRIM(university), ''), 'Not Specified') AS university, COUNT(*)::INTEGER AS count
       FROM user_profiles
       GROUP BY 1
       ORDER BY count DESC
       LIMIT 8;`
    ),
    db.query(
      `SELECT type AS category, COUNT(*)::INTEGER AS count
       FROM opportunities
       WHERE publication_status = 'published'
       GROUP BY type
       ORDER BY count DESC;`
    ),
    db.query(
      `SELECT COALESCE(c.name, r.requested_type, 'Unspecified') AS category, COUNT(*)::INTEGER AS count
       FROM opportunity_requests r
       LEFT JOIN categories c ON c.id = r.category_id
       GROUP BY 1
       ORDER BY count DESC
       LIMIT 8;`
    ),
  ]);

  return {
    metrics: countsRes.rows[0],
    charts: {
      users_by_role: usersByRoleRes.rows,
      users_by_field: usersByFieldRes.rows,
      users_by_university: usersByUniversityRes.rows,
      opportunities_by_category: oppsByCategoryRes.rows,
      requested_categories: topRequestsRes.rows,
    },
  };
};

/**
 * Lists users with search & filters (role, academic_field, university) for Admin User Management.
 * Never returns password_hash.
 */
const listUsersForAdmin = async (query) => {
  const { page, limit, offset } = parsePagination(query, 20, 100);
  const params = [];
  const conditions = [];

  if (query.role) {
    params.push(query.role.trim());
    conditions.push(`u.role = $${params.length}`);
  }
  if (query.field) {
    params.push(`%${query.field.trim()}%`);
    conditions.push(`p.academic_field ILIKE $${params.length}`);
  }
  if (query.university) {
    params.push(`%${query.university.trim()}%`);
    conditions.push(`p.university ILIKE $${params.length}`);
  }
  if (query.search) {
    params.push(`%${query.search.trim()}%`);
    const idx = params.length;
    conditions.push(`(u.name ILIKE $${idx} OR u.email ILIKE $${idx} OR p.university ILIKE $${idx})`);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRes, itemsRes] = await Promise.all([
    db.query(
      `SELECT COUNT(*)::INTEGER AS total
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       ${whereSql};`,
      params
    ),
    db.query(
      `SELECT
         u.id, u.name, u.email, u.role, u.organization_name, u.is_active, u.created_at,
         p.education_level, p.university, p.academic_field, p.skills, p.interests,
         (SELECT COUNT(*)::INTEGER FROM applications a WHERE a.user_id = u.id) AS applications_count,
         (SELECT COUNT(*)::INTEGER FROM saved_opportunities s WHERE s.user_id = u.id) AS saved_count
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       ${whereSql}
       ORDER BY u.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2};`,
      [...params, limit, offset]
    ),
  ]);

  const total = countRes.rows[0]?.total || 0;
  return {
    items: itemsRes.rows,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
};

/**
 * Updates a user's role or active status (guarded against admin self-lockout in controller).
 */
const getUserByIdForAdmin = async (userId) => {
  const result = await db.query(
    `SELECT id, name, username, email, role, organization_name, is_active, status_reason, created_at
     FROM users WHERE id = $1;`,
    [userId]
  );
  return result.rows[0] || null;
};

const updateUserAccountByAdmin = async (userId, { is_active, status_reason }) => {
  const result = await db.query(
    `UPDATE users
     SET
       is_active = COALESCE($1, is_active),
       status_reason = CASE
         WHEN $1 = TRUE THEN NULL
         WHEN $2::TEXT IS NOT NULL THEN $2::TEXT
         ELSE status_reason
       END,
       updated_at = NOW()
     WHERE id = $3
     RETURNING id, name, username, email, role, organization_name, is_active, status_reason, created_at, updated_at;`,
    [is_active !== undefined ? Boolean(is_active) : null, status_reason ?? null, userId]
  );
  return result.rows[0] || null;
};

/**
 * Category CRUD for Admin.
 */
const createCategory = async ({ name, slug, description, icon }) => {
  const result = await db.query(
    `INSERT INTO categories (name, slug, description, icon)
     VALUES ($1, $2, $3, $4)
     RETURNING *;`,
    [name.trim(), slug.trim().toLowerCase(), description || null, icon || null]
  );
  return result.rows[0];
};

const updateCategory = async (id, { name, slug, description, icon, is_active }) => {
  const result = await db.query(
    `UPDATE categories
     SET
       name = COALESCE($1, name),
       slug = COALESCE($2, slug),
       description = COALESCE($3, description),
       icon = COALESCE($4, icon),
       is_active = COALESCE($5, is_active)
     WHERE id = $6
     RETURNING *;`,
    [
      name ?? null,
      slug ?? null,
      description ?? null,
      icon ?? null,
      is_active !== undefined ? Boolean(is_active) : null,
      id,
    ]
  );
  return result.rows[0] || null;
};

const deleteCategory = async (id) => {
  const result = await db.query(`DELETE FROM categories WHERE id = $1 RETURNING id;`, [id]);
  return result.rows[0] || null;
};

const deleteUserByAdmin = async (userId) => {
  const result = await db.query(`DELETE FROM users WHERE id = $1 RETURNING id, email;`, [userId]);
  return result.rows[0] || null;
};

const logAdminActivity = async ({ adminId, action, targetType, targetId = null, details = null, reason = null }) => {
  const result = await db.query(
    `INSERT INTO admin_activity_logs (admin_id, action, target_type, target_id, details, reason)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *;`,
    [adminId, action, targetType, targetId, details, reason]
  );
  return result.rows[0];
};

const listAdminActivityLogs = async (query = {}) => {
  const { page, limit, offset } = parsePagination(query, 30, 100);
  const [countRes, itemsRes] = await Promise.all([
    db.query(`SELECT COUNT(*)::INTEGER AS total FROM admin_activity_logs;`),
    db.query(
      `SELECT l.*, u.name AS admin_name, u.email AS admin_email
       FROM admin_activity_logs l
       LEFT JOIN users u ON u.id = l.admin_id
       ORDER BY l.created_at DESC
       LIMIT $1 OFFSET $2;`,
      [limit, offset]
    ),
  ]);
  const total = countRes.rows[0]?.total || 0;
  return {
    items: itemsRes.rows,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
};

module.exports = {
  getAdminOverview,
  listUsersForAdmin,
  getUserByIdForAdmin,
  updateUserAccountByAdmin,
  deleteUserByAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
  logAdminActivity,
  listAdminActivityLogs,
};
