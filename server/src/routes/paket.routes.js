const express = require('express');
const router = express.Router();

const {
  getProductsAndCategories,
  getProducts,
  getCategories,
  createNewOrder,
  getOrderByCode
} = require('../controllers/paket.controller');

router.get('/products-categories', getProductsAndCategories);
router.get('/products', getProducts);
router.get('/categories', getCategories);
router.get('/orders/:referer', getOrderByCode);

router.post('/orders', createNewOrder);

module.exports = router;