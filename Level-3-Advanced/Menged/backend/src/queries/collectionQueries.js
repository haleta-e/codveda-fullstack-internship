const db = require('../config/db');

const listCollectionSources = async (onlyActive = false) => {
  const whereSql = onlyActive ? 'WHERE cs.is_active = TRUE' : '';
  const result = await db.query(
    `SELECT cs.*, c.name AS default_category_name
     FROM collection_sources cs
     LEFT JOIN categories c ON c.id = cs.default_category_id
     ${whereSql}
     ORDER BY cs.created_at DESC;`
  );
  return result.rows;
};

const getCollectionSourceById = async (id) => {
  const result = await db.query(
    `SELECT cs.*, c.name AS default_category_name
     FROM collection_sources cs
     LEFT JOIN categories c ON c.id = cs.default_category_id
     WHERE cs.id = $1;`,
    [id]
  );
  return result.rows[0] || null;
};

const createCollectionSource = async (data, adminId) => {
  const result = await db.query(
    `INSERT INTO collection_sources (
       name, source_kind, feed_url, default_category_id, default_field,
       keyword_filters, auto_publish, is_active, created_by
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *;`,
    [
      data.name.trim(),
      data.source_kind,
      data.feed_url.trim(),
      data.default_category_id || null,
      data.default_field || null,
      data.keyword_filters || [],
      Boolean(data.auto_publish),
      data.is_active !== undefined ? Boolean(data.is_active) : true,
      adminId,
    ]
  );
  return result.rows[0];
};

const updateCollectionSource = async (id, data) => {
  const result = await db.query(
    `UPDATE collection_sources
     SET
       name                = COALESCE($1, name),
       source_kind         = COALESCE($2, source_kind),
       feed_url            = COALESCE($3, feed_url),
       default_category_id = COALESCE($4, default_category_id),
       default_field       = CASE WHEN $5::BOOLEAN THEN $6 ELSE default_field END,
       keyword_filters     = COALESCE($7, keyword_filters),
       auto_publish        = COALESCE($8, auto_publish),
       is_active           = COALESCE($9, is_active),
       updated_at          = NOW()
     WHERE id = $10
     RETURNING *;`,
    [
      data.name ?? null,
      data.source_kind ?? null,
      data.feed_url ?? null,
      data.default_category_id ?? null,
      data.default_field !== undefined,
      data.default_field ?? null,
      data.keyword_filters ?? null,
      data.auto_publish !== undefined ? Boolean(data.auto_publish) : null,
      data.is_active !== undefined ? Boolean(data.is_active) : null,
      id,
    ]
  );
  return result.rows[0] || null;
};

const recordSyncStatus = async (sourceId, { status, count, error = null }) => {
  await db.query(
    `UPDATE collection_sources
     SET
       last_synced_at = NOW(),
       last_sync_status = $1,
       last_sync_count = $2,
       last_error = $3,
       updated_at = NOW()
     WHERE id = $4;`,
    [status, count, error, sourceId]
  );
};

/**
 * Checks whether a source_url has already been collected in either opportunities or submissions.
 */
const isDuplicateSourceUrl = async (sourceUrl) => {
  if (!sourceUrl) return false;
  const res = await db.query(
    `SELECT 1 FROM opportunities WHERE source_url = $1
     UNION ALL
     SELECT 1 FROM opportunity_submissions WHERE source_url = $1
     LIMIT 1;`,
    [sourceUrl]
  );
  return res.rows.length > 0;
};

const deleteCollectionSource = async (id) => {
  const result = await db.query(`DELETE FROM collection_sources WHERE id = $1 RETURNING id;`, [id]);
  return result.rows[0] || null;
};

module.exports = {
  listCollectionSources,
  getCollectionSourceById,
  createCollectionSource,
  updateCollectionSource,
  deleteCollectionSource,
  recordSyncStatus,
  isDuplicateSourceUrl,
};
