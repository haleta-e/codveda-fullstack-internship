const db = require('../config/db');
const { parsePagination } = require('../utils/queryHelpers');

/**
 * Resolves a category record by ID or name (case-insensitive).
 */
const resolveCategory = async ({ category_id, type }) => {
  if (category_id) {
    const res = await db.query(
      `SELECT id, name, slug FROM categories WHERE id = $1 AND is_active = TRUE;`,
      [category_id]
    );
    return res.rows[0] || null;
  }
  if (type) {
    const res = await db.query(
      `SELECT id, name, slug FROM categories WHERE LOWER(name) = LOWER($1) OR LOWER(slug) = LOWER($1);`,
      [type.trim()]
    );
    return res.rows[0] || null;
  }
  return null;
};

/**
 * Lists all active categories with published opportunity counts.
 */
const listCategoriesWithCounts = async (includeInactive = false) => {
  const whereClause = includeInactive ? '' : 'WHERE c.is_active = TRUE';
  const result = await db.query(
    `SELECT
       c.id,
       c.name,
       c.slug,
       c.description,
       c.icon,
       c.is_active,
       c.created_at,
       COUNT(o.id) FILTER (
         WHERE o.publication_status = 'published'
           AND (o.deadline IS NULL OR o.deadline >= CURRENT_DATE)
       )::INTEGER AS active_opportunities_count
     FROM categories c
     LEFT JOIN opportunities o ON o.category_id = c.id
     ${whereClause}
     GROUP BY c.id
     ORDER BY c.id ASC;`
  );
  return result.rows;
};

/**
 * Lists opportunities with full Level 2 filters, dynamic expiry detection, sorting, and pagination.
 */
const listOpportunities = async (query, { includeUnpublished = false } = {}) => {
  const { page, limit, offset } = parsePagination(query, 12, 50);
  const params = [];
  const conditions = [];

  if (!includeUnpublished) {
    conditions.push(`o.publication_status = 'published'`);
  } else if (query.publication_status) {
    params.push(query.publication_status);
    conditions.push(`o.publication_status = $${params.length}`);
  }

  // Exclude expired listings by default on public views unless include_expired=true
  if (query.include_expired !== 'true' && !includeUnpublished) {
    conditions.push(`(o.deadline IS NULL OR o.deadline >= CURRENT_DATE)`);
  } else if (query.only_expired === 'true') {
    conditions.push(`o.deadline IS NOT NULL AND o.deadline < CURRENT_DATE`);
  }

  if (query.type || query.category) {
    const val = (query.type || query.category).trim();
    params.push(val);
    conditions.push(`(LOWER(o.type) = LOWER($${params.length}) OR LOWER(c.slug) = LOWER($${params.length}))`);
  }

  if (query.category_id) {
    params.push(Number.parseInt(query.category_id, 10));
    conditions.push(`o.category_id = $${params.length}`);
  }

  if (query.field) {
    params.push(`%${query.field.trim()}%`);
    conditions.push(`o.field ILIKE $${params.length}`);
  }

  if (query.location) {
    params.push(`%${query.location.trim()}%`);
    conditions.push(`o.location ILIKE $${params.length}`);
  }

  if (query.work_arrangement) {
    params.push(query.work_arrangement.trim());
    conditions.push(`LOWER(o.work_arrangement) = LOWER($${params.length})`);
  }

  if (query.deadline_before) {
    params.push(query.deadline_before.trim());
    conditions.push(`o.deadline IS NOT NULL AND o.deadline <= $${params.length}::DATE`);
  }

  if (query.featured === 'true') {
    conditions.push(`o.is_featured = TRUE`);
  }

  if (query.search) {
    params.push(`%${query.search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(o.title ILIKE $${idx} OR o.organization ILIKE $${idx} OR o.description ILIKE $${idx} OR o.field ILIKE $${idx})`
    );
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderSql = 'ORDER BY o.created_at DESC, o.id DESC';
  if (query.sort === 'deadline') {
    orderSql = 'ORDER BY (o.deadline IS NULL) ASC, o.deadline ASC, o.created_at DESC';
  } else if (query.sort === 'featured') {
    orderSql = 'ORDER BY o.is_featured DESC, o.created_at DESC';
  }

  const countRes = await db.query(
    `SELECT COUNT(*)::INTEGER AS total
     FROM opportunities o
     LEFT JOIN categories c ON c.id = o.category_id
     ${whereSql};`,
    params
  );
  const total = countRes.rows[0]?.total || 0;

  const dataParams = [...params, limit, offset];
  const dataRes = await db.query(
    `SELECT
       o.*,
       c.slug AS category_slug,
       (o.deadline IS NOT NULL AND o.deadline < CURRENT_DATE) AS is_expired
     FROM opportunities o
     LEFT JOIN categories c ON c.id = o.category_id
     ${whereSql}
     ${orderSql}
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length};`,
    dataParams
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
 * Fetches featured active opportunities for the homepage showcase.
 */
const getFeaturedOpportunities = async (limit = 6) => {
  const result = await db.query(
    `SELECT
       o.*,
       c.slug AS category_slug,
       (o.deadline IS NOT NULL AND o.deadline < CURRENT_DATE) AS is_expired
     FROM opportunities o
     LEFT JOIN categories c ON c.id = o.category_id
     WHERE o.publication_status = 'published'
       AND o.is_featured = TRUE
       AND (o.deadline IS NULL OR o.deadline >= CURRENT_DATE)
     ORDER BY o.deadline ASC NULLS LAST, o.created_at DESC
     LIMIT $1;`,
    [limit]
  );
  return result.rows;
};

/**
 * Fetches personalized opportunity feed matching a user's academic field, skills, or interests.
 */
const getPersonalizedOpportunities = async (profile, limit = 6) => {
  const skills = Array.isArray(profile?.skills) ? profile.skills : [];
  const interests = Array.isArray(profile?.interests) ? profile.interests : [];
  const careerInterests = Array.isArray(profile?.career_interests) ? profile.career_interests : [];
  const allKeywords = [...new Set([...skills, ...interests, ...careerInterests])];
  const field = profile?.academic_field ? `%${profile.academic_field.trim()}%` : null;

  const result = await db.query(
    `SELECT
       o.*,
       c.slug AS category_slug,
       (o.deadline IS NOT NULL AND o.deadline < CURRENT_DATE) AS is_expired,
       (
         CASE WHEN $1::TEXT IS NOT NULL AND o.field ILIKE $1 THEN 3 ELSE 0 END +
         CASE WHEN $2::TEXT[] IS NOT NULL AND cardinality($2::TEXT[]) > 0 AND o.required_skills && $2::TEXT[] THEN 2 ELSE 0 END +
         CASE WHEN $2::TEXT[] IS NOT NULL AND cardinality($2::TEXT[]) > 0 AND o.type = ANY($2::TEXT[]) THEN 2 ELSE 0 END +
         CASE WHEN o.is_featured THEN 1 ELSE 0 END
       ) AS relevance_score
     FROM opportunities o
     LEFT JOIN categories c ON c.id = o.category_id
     WHERE o.publication_status = 'published'
       AND (o.deadline IS NULL OR o.deadline >= CURRENT_DATE)
     ORDER BY relevance_score DESC, o.created_at DESC
     LIMIT $3;`,
    [field, allKeywords, limit]
  );

  return result.rows;
};

/**
 * Fetches public platform statistics for the homepage counters.
 */
const getPublicPlatformStats = async () => {
  const result = await db.query(
    `SELECT
       (SELECT COUNT(*)::INTEGER FROM opportunities WHERE publication_status = 'published' AND (deadline IS NULL OR deadline >= CURRENT_DATE)) AS active_opportunities,
       (SELECT COUNT(DISTINCT organization)::INTEGER FROM opportunities WHERE publication_status = 'published') AS partner_organizations,
       (SELECT COUNT(*)::INTEGER FROM categories WHERE is_active = TRUE) AS categories_count,
       (SELECT COUNT(*)::INTEGER FROM users WHERE is_active = TRUE) AS registered_users;`
  );
  return result.rows[0];
};

/**
 * Fetches a single opportunity by ID.
 */
const getOpportunityById = async (id) => {
  const result = await db.query(
    `SELECT
       o.*,
       c.slug AS category_slug,
       (o.deadline IS NOT NULL AND o.deadline < CURRENT_DATE) AS is_expired
     FROM opportunities o
     LEFT JOIN categories c ON c.id = o.category_id
     WHERE o.id = $1;`,
    [id]
  );
  return result.rows[0] || null;
};

/**
 * Inserts a new opportunity record.
 */
const createOpportunity = async (data) => {
  const result = await db.query(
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
       $15, $16, $17, $18,
       $19, $20
     )
     RETURNING *;`,
    [
      data.title,
      data.organization,
      data.organization_logo || null,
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
      Boolean(data.is_featured),
      data.publication_status || 'published',
      data.source_type || 'admin',
      data.created_by || null,
    ]
  );
  return result.rows[0];
};

/**
 * Updates an existing opportunity record.
 */
const updateOpportunity = async (id, data) => {
  const result = await db.query(
    `UPDATE opportunities
     SET
       title                    = COALESCE($1, title),
       organization             = COALESCE($2, organization),
       organization_logo        = CASE WHEN $3::BOOLEAN THEN $4 ELSE organization_logo END,
       category_id              = COALESCE($5, category_id),
       type                     = COALESCE($6, type),
       field                    = CASE WHEN $7::BOOLEAN THEN $8 ELSE field END,
       description              = COALESCE($9, description),
       eligibility              = CASE WHEN $10::BOOLEAN THEN $11 ELSE eligibility END,
       education_requirements   = CASE WHEN $12::BOOLEAN THEN $13 ELSE education_requirements END,
       required_skills          = COALESCE($14, required_skills),
       work_arrangement         = COALESCE($15, work_arrangement),
       location                 = CASE WHEN $16::BOOLEAN THEN $17 ELSE location END,
       deadline                 = CASE WHEN $18::BOOLEAN THEN $19::DATE ELSE deadline END,
       application_instructions = CASE WHEN $20::BOOLEAN THEN $21 ELSE application_instructions END,
       source_url               = CASE WHEN $22::BOOLEAN THEN $23 ELSE source_url END,
       application_url          = CASE WHEN $24::BOOLEAN THEN $25 ELSE application_url END,
       is_featured              = COALESCE($26, is_featured),
       publication_status       = COALESCE($27, publication_status),
       updated_at               = NOW()
     WHERE id = $28
     RETURNING *;`,
    [
      data.title ?? null,
      data.organization ?? null,
      data.organization_logo !== undefined,
      data.organization_logo ?? null,
      data.category_id ?? null,
      data.type ?? null,
      data.field !== undefined,
      data.field ?? null,
      data.description ?? null,
      data.eligibility !== undefined,
      data.eligibility ?? null,
      data.education_requirements !== undefined,
      data.education_requirements ?? null,
      data.required_skills ?? null,
      data.work_arrangement ?? null,
      data.location !== undefined,
      data.location ?? null,
      data.deadline !== undefined,
      data.deadline || null,
      data.application_instructions !== undefined,
      data.application_instructions ?? null,
      data.source_url !== undefined,
      data.source_url ?? null,
      data.application_url !== undefined,
      data.application_url ?? null,
      data.is_featured !== undefined ? Boolean(data.is_featured) : null,
      data.publication_status ?? null,
      id,
    ]
  );
  return result.rows[0] || null;
};

/**
 * Deletes an opportunity by ID.
 */
const deleteOpportunity = async (id) => {
  const result = await db.query(
    `DELETE FROM opportunities WHERE id = $1 RETURNING id;`,
    [id]
  );
  return result.rows[0] || null;
};

/**
 * Marks all past-deadline published opportunities as archived (optional admin action).
 */
const archiveExpiredOpportunities = async () => {
  const result = await db.query(
    `UPDATE opportunities
     SET publication_status = 'archived', updated_at = NOW()
     WHERE publication_status = 'published'
       AND deadline IS NOT NULL
       AND deadline < CURRENT_DATE
     RETURNING id, title;`
  );
  return result.rows;
};

module.exports = {
  resolveCategory,
  listCategoriesWithCounts,
  listOpportunities,
  getFeaturedOpportunities,
  getPersonalizedOpportunities,
  getPublicPlatformStats,
  getOpportunityById,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  archiveExpiredOpportunities,
};
