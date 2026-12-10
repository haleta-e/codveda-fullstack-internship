const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const collectionController = require('../controllers/collectionController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

// Every route under /api/admin requires an authenticated administrator
router.use(authenticate, authorizeRoles('admin'));

// Dashboard overview & analytics
router.get('/overview', adminController.getOverview);

// Opportunity management
router.get('/opportunities', adminController.listOpportunitiesForAdmin);
router.post('/opportunities/bulk', adminController.bulkCreateOpportunities);
router.post('/opportunities/archive-expired', adminController.archiveExpired);

// Submission review & bulk actions
router.get('/submissions', adminController.listSubmissions);
router.post('/submissions/bulk-review', adminController.bulkReviewSubmissions);
router.put('/submissions/:id/approve', adminController.approveSubmission);
router.put('/submissions/:id/reject', adminController.rejectSubmission);

// User management
router.get('/users', adminController.listUsers);
router.put('/users/:id', adminController.updateUserAccount);
router.delete('/users/:id', adminController.deleteUserAccount);

// User opportunity requests
router.get('/requests', adminController.listRequests);
router.put('/requests/:id', adminController.updateRequestStatus);
router.post('/requests/:id/decision', adminController.decideRequest);

// Admin activity audit logs
router.get('/activity-logs', adminController.getActivityLogs);

// Category management
router.get('/categories', adminController.listCategoriesAdmin);
router.post('/categories', adminController.createCategory);
router.put('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);

// Automated collection sources & sync triggers
router.get('/sources', collectionController.listSources);
router.post('/sources', collectionController.createSource);
router.put('/sources/:id', collectionController.updateSource);
router.delete('/sources/:id', collectionController.deleteSource);
router.post('/sources/sync', collectionController.triggerSync);

module.exports = router;
