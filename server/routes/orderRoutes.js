const express = require('express');
const { createOrder, getOrders, updateOrder } = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const rateLimit = require('../middleware/rateLimit');
const router = express.Router();
router.post('/', rateLimit({ windowMs: 10 * 60 * 1000, max: 12, message: 'Too many checkout attempts. Please wait a few minutes.' }), createOrder);
router.get('/', protect, adminOnly, getOrders);
router.patch('/:id', protect, adminOnly, updateOrder);
module.exports = router;
