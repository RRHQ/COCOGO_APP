const express = require('express');
const router = express.Router();

const {
  generateBarcodeImage
} = require('../controllers/barcode.controller');

router.get('/barcode/:code', generateBarcodeImage);

module.exports = router;
