const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const documentQueries = require('../queries/documentQueries');
const { isValidId } = require('../utils/validators');

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads/documents');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB per file
const MAX_USER_STORAGE_BYTES = 50 * 1024 * 1024; // 50 MB total per user

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const VALID_DOC_TYPES = new Set([
  'cv',
  'essay',
  'report_card',
  'transcript',
  'certificate',
  'personal_statement',
  'other',
]);

const getEncryptionKey = () => {
  const secret = process.env.DOCUMENT_ENCRYPTION_KEY || process.env.JWT_SECRET || 'menged-vault-dev-key';
  return crypto.scryptSync(secret, 'menged-document-vault-salt', 32);
};

/**
 * Verifies file magic-byte signatures to prevent disguised executables or scripts.
 */
const matchesMagicBytes = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.slice(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  if (mimeType === 'application/msword') {
    return buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0;
  }
  return false;
};

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      return cb(new Error('Unsupported file type. Upload PDF, DOCX, DOC, PNG, or JPG (max 5 MB).'));
    }
    cb(null, true);
  },
});

const listDocuments = async (req, res, next) => {
  try {
    const [items, usage] = await Promise.all([
      documentQueries.listDocumentsByUser(req.user.id),
      documentQueries.getUserStorageUsage(req.user.id),
    ]);
    res.status(200).json({
      success: true,
      count: items.length,
      storage: {
        usedBytes: usage.usedBytes,
        limitBytes: MAX_USER_STORAGE_BYTES,
      },
      data: items,
    });
  } catch (err) {
    next(err);
  }
};

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a file to upload.' });
    }

    if (!matchesMagicBytes(req.file.buffer, req.file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'Security check failed: file contents do not match the declared file type.',
      });
    }

    const usage = await documentQueries.getUserStorageUsage(req.user.id);
    if (usage.usedBytes + req.file.size > MAX_USER_STORAGE_BYTES) {
      return res.status(413).json({
        success: false,
        message: 'Storage limit reached (50 MB max). Delete older documents to free space.',
      });
    }

    const rawType = String(req.body.doc_type || 'cv').trim();
    const docType = VALID_DOC_TYPES.has(rawType) ? rawType : 'other';
    const title = String(req.body.title || req.file.originalname || 'Untitled Document')
      .trim()
      .slice(0, 180);
    const description = req.body.description ? String(req.body.description).trim().slice(0, 500) : null;

    // AES-256-GCM encryption at rest
    const iv = crypto.randomBytes(12);
    const key = getEncryptionKey();
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(req.file.buffer), cipher.final()]);
    const authTag = cipher.getAuthTag();

    const storedFilename = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}.enc`;
    fs.writeFileSync(path.join(UPLOAD_DIR, storedFilename), encrypted);

    const record = await documentQueries.createDocument({
      userId: req.user.id,
      docType,
      title,
      description,
      originalFilename: req.file.originalname,
      storedFilename,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex'),
      isEncrypted: true,
    });

    res.status(201).json({
      success: true,
      message: 'Document encrypted and saved to your vault.',
      data: record,
    });
  } catch (err) {
    next(err);
  }
};

const serveDocumentFile = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid document ID.' });
    }
    const doc = await documentQueries.getDocumentByIdForUser(Number(req.params.id), req.user.id);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }
    const filePath = path.join(UPLOAD_DIR, doc.stored_filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Stored file not found on server.' });
    }

    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader(
      'Content-Disposition',
      `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${encodeURIComponent(doc.original_filename)}"`
    );

    if (doc.is_encrypted && doc.iv && doc.auth_tag) {
      const encrypted = fs.readFileSync(filePath);
      const key = getEncryptionKey();
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(doc.iv, 'hex'));
      decipher.setAuthTag(Buffer.from(doc.auth_tag, 'hex'));
      const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
      return res.send(decrypted);
    }

    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
};

const deleteDocument = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid document ID.' });
    }
    const deleted = await documentQueries.deleteDocumentForUser(Number(req.params.id), req.user.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Document not found.' });
    }
    const filePath = path.join(UPLOAD_DIR, deleted.stored_filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.status(200).json({ success: true, message: 'Document deleted from vault.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  uploadMiddleware,
  listDocuments,
  uploadDocument,
  serveDocumentFile,
  deleteDocument,
};
