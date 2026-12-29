const express = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
const chatController = require('../controllers/chatController');

const router = express.Router();

router.use(verifyToken);

router.post('/', chatController.sendMessage);

module.exports = router;
