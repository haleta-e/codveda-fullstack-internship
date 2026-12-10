const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const {
  uploadMiddleware,
  listDocuments,
  uploadDocument,
  serveDocumentFile,
  deleteDocument,
} = require('../controllers/documentController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const documentUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many uploads. Please wait a few minutes.' },
});

router.use(authenticate, authorizeRoles('student'));

router.get('/', listDocuments);
router.post('/', documentUploadLimiter, uploadMiddleware.single('file'), uploadDocument);
router.get('/:id/file', serveDocumentFile);
router.delete('/:id', deleteDocument);

module.exports = router;
