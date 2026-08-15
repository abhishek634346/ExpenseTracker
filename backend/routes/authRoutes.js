const express = require('express');
const router = express.Router();
const { signup, login, refresh, me } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/signup', signup);
router.post('/login', login);
router.post('/refresh', refresh);
router.get('/me', protect, me);

module.exports = router;
