const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const documentQueries = require('../queries/documentQueries');
const { isValidId } = require('../utils/validators');

const UPLOAD_DIR = path.resolve(__dirname, '../../uploads/documents');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const VALID_DOC_TYPES = new Set(['cv', 'transcript', 'certificate', 'personal_statement', 'other']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = /^[.a-z0-9]{1,10}$/.test(ext) ? ext : '';
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${safeExt}`);
  },
});

const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TYPES.has(file.mimetype)) {
      return cb(new Error('Unsupported file type. Upload PDF, DOCX, DOC, PNG, or JPG (max 5MB).'));
    }
    cb(null, true);
  },
});

const listDocuments = async (req, res, next) => {
  try {
    const items = await documentQueries.listDocumentsByUser(req.user.id);
    res.status(200).json({ success: true, count: items.length, data: items });
  } catch (err) {
    next(err);
  }
};

const uploadDocument = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a file to upload.' });
    }
    const rawType = String(req.body.doc_type || 'cv').trim();
    const docType = VALID_DOC_TYPES.has(rawType) ? rawType : 'other';
    const title = String(req.body.title || req.file.originalname || 'Untitled Document').trim().slice(0, 180);

    const record = await documentQueries.createDocument({
      userId: req.user.id,
      docType,
      title,
      originalFilename: req.file.originalname,
      storedFilename: req.file.filename,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
    });

    res.status(201).json({
      success: true,
      message: 'Document uploaded to your vault.',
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
    res.setHeader(
      'Content-Disposition',
      `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${encodeURIComponent(doc.original_filename)}"`
    );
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
