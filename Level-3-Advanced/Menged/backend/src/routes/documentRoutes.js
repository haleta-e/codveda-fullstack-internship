const express = require('express');
const router = express.Router();
const {
  uploadMiddleware,
  listDocuments,
  uploadDocument,
  serveDocumentFile,
  deleteDocument,
} = require('../controllers/documentController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate, authorizeRoles('student'));

router.get('/', listDocuments);
router.post('/', uploadMiddleware.single('file'), uploadDocument);
router.get('/:id/file', serveDocumentFile);
router.delete('/:id', deleteDocument);

module.exports = router;
