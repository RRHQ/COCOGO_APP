const express = require('express');
const router = express.Router();

const {
  initiatePayment,
  handlePaymentWebhook,
  getPaymentStatus
} = require('../controllers/payment.controller');

// Public endpoints
router.get('/payment', initiatePayment);
router.post('/payment/webhook', handlePaymentWebhook);
router.get('/payment/status/:purchaseId', getPaymentStatus);

module.exports = router;
