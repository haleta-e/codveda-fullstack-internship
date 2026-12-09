const express = require('express');
const router = express.Router();
const { register, login, logout, getMe, updateAccount, changePassword } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/me', authenticate, getMe);
router.put('/account', authenticate, updateAccount);
router.put('/password', authenticate, changePassword);

module.exports = router;
