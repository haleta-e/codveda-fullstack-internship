/**
 * Shared SQL pagination & filtering helpers.
 */

/**
 * Parses ?page and ?limit query params into bounded integers for PostgreSQL LIMIT/OFFSET.
 */
const parsePagination = (query, defaultLimit = 12, maxLimit = 50) => {
  const pageRaw = Number.parseInt(query.page, 10);
  const limitRaw = Number.parseInt(query.limit, 10);

  const page = !Number.isNaN(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const limit =
    !Number.isNaN(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, maxLimit) : defaultLimit;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
};

module.exports = {
  parsePagination,
};
