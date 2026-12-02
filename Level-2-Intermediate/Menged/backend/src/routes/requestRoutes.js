const express = require('express');
const router = express.Router();
const { createRequest, getMyRequests } = require('../controllers/requestController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.post('/', createRequest);
router.get('/mine', getMyRequests);

module.exports = router;
