const db = require('../config/db');

const listDocumentsByUser = async (userId) => {
  const result = await db.query(
    `SELECT id, user_id, doc_type, title, description, original_filename, stored_filename,
            mime_type, file_size, is_encrypted, created_at
     FROM documents
     WHERE user_id = $1
     ORDER BY created_at DESC;`,
    [userId]
  );
  return result.rows;
};

const getUserStorageUsage = async (userId) => {
  const result = await db.query(
    `SELECT COALESCE(SUM(file_size), 0)::BIGINT AS used_bytes, COUNT(*)::INTEGER AS file_count
     FROM documents
     WHERE user_id = $1;`,
    [userId]
  );
  return {
    usedBytes: Number(result.rows[0]?.used_bytes || 0),
    fileCount: Number(result.rows[0]?.file_count || 0),
  };
};

const getDocumentByIdForUser = async (id, userId) => {
  const result = await db.query(
    `SELECT id, user_id, doc_type, title, description, original_filename, stored_filename,
            mime_type, file_size, iv, auth_tag, is_encrypted, created_at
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
  description = null,
  originalFilename,
  storedFilename,
  mimeType,
  fileSize,
  iv = null,
  authTag = null,
  isEncrypted = false,
}) => {
  const result = await db.query(
    `INSERT INTO documents (
       user_id, doc_type, title, description, original_filename, stored_filename,
       mime_type, file_size, iv, auth_tag, is_encrypted
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id, user_id, doc_type, title, description, original_filename, stored_filename,
               mime_type, file_size, is_encrypted, created_at;`,
    [
      userId,
      docType,
      title,
      description,
      originalFilename,
      storedFilename,
      mimeType,
      fileSize,
      iv,
      authTag,
      isEncrypted,
    ]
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
  getUserStorageUsage,
  getDocumentByIdForUser,
  createDocument,
  deleteDocumentForUser,
};
