const db = require('../config/db');

const createNotification = async ({ userId, type, title, message, link = null, metadata = {} }) => {
  const { rows } = await db.query(
    `INSERT INTO notifications (user_id, type, title, message, link, metadata)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, user_id, type, title, message, link, is_read, metadata, created_at;`,
    [userId, type, title, message, link, JSON.stringify(metadata || {})]
  );
  return rows[0];
};

const createBulkNotifications = async (items) => {
  if (!items || items.length === 0) return [];
  const results = [];
  for (const item of items) {
    const created = await createNotification(item);
    results.push(created);
  }
  return results;
};

const findUserNotifications = async (userId, { limit = 25, offset = 0 } = {}) => {
  const [{ rows }, countRes] = await Promise.all([
    db.query(
      `SELECT id, user_id, type, title, message, link, is_read, metadata, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3;`,
      [userId, limit, offset]
    ),
    db.query(
      `SELECT COUNT(*)::INTEGER AS unread_count
       FROM notifications
       WHERE user_id = $1 AND is_read = FALSE;`,
      [userId]
    ),
  ]);

  return {
    notifications: rows,
    unreadCount: countRes.rows[0]?.unread_count || 0,
  };
};

const markAsRead = async (id, userId) => {
  const { rows } = await db.query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE id = $1 AND user_id = $2
     RETURNING id, user_id, type, title, message, link, is_read, metadata, created_at;`,
    [id, userId]
  );
  return rows[0] || null;
};

const markAllAsRead = async (userId) => {
  const { rowCount } = await db.query(
    `UPDATE notifications
     SET is_read = TRUE
     WHERE user_id = $1 AND is_read = FALSE;`,
    [userId]
  );
  return rowCount;
};

const deleteNotification = async (id, userId) => {
  const { rows } = await db.query(
    `DELETE FROM notifications
     WHERE id = $1 AND user_id = $2
     RETURNING id;`,
    [id, userId]
  );
  return rows[0] || null;
};

const findActiveAdminIds = async () => {
  const { rows } = await db.query(
    `SELECT id FROM users WHERE role = 'admin' AND is_active = TRUE;`
  );
  return rows.map((r) => r.id);
};

/**
 * Finds active students whose academic field, skills, or interests match an opportunity.
 * Falls back to up to 50 recent active students if no field/skill filter matches.
 */
const findRelevantStudentIds = async (opportunity) => {
  const field = (opportunity?.field || '').trim();
  const type = (opportunity?.type || '').trim();
  const skills = Array.isArray(opportunity?.required_skills) ? opportunity.required_skills : [];

  const { rows } = await db.query(
    `SELECT DISTINCT u.id
     FROM users u
     LEFT JOIN user_profiles p ON p.user_id = u.id
     WHERE u.role = 'student'
       AND u.is_active = TRUE
       AND (
         ($1 <> '' AND COALESCE(p.academic_field, '') ILIKE '%' || $1 || '%')
         OR ($2 <> '' AND $2 = ANY(COALESCE(p.interests, '{}')))
         OR (CARDINALITY($3::TEXT[]) > 0 AND COALESCE(p.skills, '{}') && $3::TEXT[])
         OR (p.user_id IS NULL)
       )
     LIMIT 100;`,
    [field, type, skills]
  );

  return rows.map((r) => r.id);
};

/**
 * Finds saved or active tracked applications whose opportunity deadline is 1, 3, or 7 days away
 * and have not already triggered a deadline_alert for that day window.
 */
const findUpcomingDeadlineTargets = async () => {
  const { rows } = await db.query(
    `WITH targets AS (
       SELECT a.user_id, o.id AS opportunity_id, o.title, o.organization, o.deadline,
              (o.deadline - CURRENT_DATE) AS days_left
       FROM applications a
       JOIN opportunities o ON o.id = a.opportunity_id
       WHERE a.status NOT IN ('Accepted', 'Rejected', 'Withdrawn')
         AND o.is_active = TRUE
         AND o.deadline IS NOT NULL
       UNION
       SELECT s.user_id, o.id AS opportunity_id, o.title, o.organization, o.deadline,
              (o.deadline - CURRENT_DATE) AS days_left
       FROM saved_opportunities s
       JOIN opportunities o ON o.id = s.opportunity_id
       WHERE o.is_active = TRUE
         AND o.deadline IS NOT NULL
     )
     SELECT t.*
     FROM targets t
     WHERE t.days_left IN (1, 3, 7)
       AND NOT EXISTS (
         SELECT 1 FROM notifications n
         WHERE n.user_id = t.user_id
           AND n.type = 'deadline_alert'
           AND (n.metadata->>'opportunityId')::INT = t.opportunity_id
           AND (n.metadata->>'daysLeft')::INT = t.days_left
       );`
  );
  return rows;
};

module.exports = {
  createNotification,
  createBulkNotifications,
  findUserNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  findActiveAdminIds,
  findRelevantStudentIds,
  findUpcomingDeadlineTargets,
};
