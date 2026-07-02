const express = require('express');
const router = express.Router();

const {
  getLoginPage,
  handleLogin,
  handleLogout,
  getDashboard,
  getIntegrationSettings,
  updateDigiflazzIntegration,
  updateDompetxIntegration,
  getProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  getTransactions,
  getTransactionDetail,
  getSalesData,
  getDigiflazzBalance,
  getDigiflazzPricelist
} = require('../controllers/admin.controller');

const {
  isAdminAuthenticated,
  isAdminNotAuthenticated
} = require('../middlewares/auth.middleware');

// Authentication routes
router.get('/login', isAdminNotAuthenticated, getLoginPage);
router.post('/login', isAdminNotAuthenticated, handleLogin);
router.get('/logout', isAdminAuthenticated, handleLogout);

// Dashboard routes
router.get('/dashboard', isAdminAuthenticated, getDashboard);

// Integration settings
router.get('/integration-settings', isAdminAuthenticated, getIntegrationSettings);
router.post('/integration/digiflazz', isAdminAuthenticated, updateDigiflazzIntegration);
router.post('/integration/dompetx', isAdminAuthenticated, updateDompetxIntegration);

// Digiflazz API routes
router.post('/api/digiflazz/balance', isAdminAuthenticated, getDigiflazzBalance);
router.post('/api/digiflazz/pricelist', isAdminAuthenticated, getDigiflazzPricelist);

// Product management
router.get('/products', isAdminAuthenticated, getProducts);
router.post('/products/add', isAdminAuthenticated, addProduct);
router.post('/products/update', isAdminAuthenticated, updateProduct);
router.delete('/products/:id', isAdminAuthenticated, deleteProduct);

// Transactions
router.get('/transactions', isAdminAuthenticated, getTransactions);
router.get('/transactions/:id', isAdminAuthenticated, getTransactionDetail);

// Sales data
router.get('/sales-data', isAdminAuthenticated, getSalesData);

module.exports = router;
