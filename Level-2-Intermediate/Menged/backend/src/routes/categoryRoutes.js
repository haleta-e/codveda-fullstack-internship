const express = require('express');
const router = express.Router();
const { getAllCategories } = require('../controllers/opportunityController');

router.get('/', getAllCategories);

module.exports = router;
