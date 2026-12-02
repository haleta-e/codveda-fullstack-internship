const express = require('express');
const router = express.Router();
const { createRequest, getMyRequests } = require('../controllers/requestController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

router.use(authenticate, authorizeRoles('student', 'admin'));
router.post('/', createRequest);
router.get('/mine', getMyRequests);

module.exports = router;
