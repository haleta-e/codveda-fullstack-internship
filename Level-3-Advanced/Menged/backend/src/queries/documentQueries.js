const db = require('../config/db');

const listDocumentsByUser = async (userId) => {
  const result = await db.query(
    `SELECT id, user_id, doc_type, title, original_filename, stored_filename, mime_type, file_size, created_at
     FROM documents
     WHERE user_id = $1
     ORDER BY created_at DESC;`,
    [userId]
  );
  return result.rows;
};

const getDocumentByIdForUser = async (id, userId) => {
  const result = await db.query(
    `SELECT id, user_id, doc_type, title, original_filename, stored_filename, mime_type, file_size, created_at
     FROM documents
     WHERE id = $1 AND user_id = $2;`,
    [id, userId]
  );
  return result.rows[0] || null;
};

const createDocument = async ({
  userId,
  docType,
  title,
  originalFilename,
  storedFilename,
  mimeType,
  fileSize,
}) => {
  const result = await db.query(
    `INSERT INTO documents (user_id, doc_type, title, original_filename, stored_filename, mime_type, file_size)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, user_id, doc_type, title, original_filename, stored_filename, mime_type, file_size, created_at;`,
    [userId, docType, title, originalFilename, storedFilename, mimeType, fileSize]
  );
  return result.rows[0];
};

const deleteDocumentForUser = async (id, userId) => {
  const result = await db.query(
    `DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING id, stored_filename;`,
    [id, userId]
  );
  return result.rows[0] || null;
};

module.exports = {
  listDocumentsByUser,
  getDocumentByIdForUser,
  createDocument,
  deleteDocumentForUser,
};
