const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const DompetxService = require('../services/dompetx.service');
const DigiflazzService = require('../services/digiflazz.service');

const websocketHelper = require('../utils/websocket.helper');
const prisma = new PrismaClient();

/**
 * Admin Login - GET
 */
const getLoginPage = (req, res) => {
  res.render('admin/login');
};

/**
 * Admin Login - POST
 */
const handleLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.render('admin/login', {
        error: 'Username and password required'
      });
    }

    const admin = await prisma.adminUser.findUnique({
      where: { username }
    });

    if (!admin) {
      return res.render('admin/login', {
        error: 'Invalid credentials'
      });
    }

    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return res.render('admin/login', {
        error: 'Invalid credentials'
      });
    }

    // Create session
    req.session.adminId = admin.id;
    req.session.adminUsername = admin.username;

    res.redirect('/admin/dashboard');
  } catch (error) {
    console.error('Login error:', error);
    res.render('admin/login', {
      error: 'An error occurred during login'
    });
  }
};

/**
 * Admin Logout
 */
const handleLogout = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Session destroy error:', error);
    }
    res.redirect('/admin/login');
  });
};

/**
 * Dashboard Home
 */
const getDashboard = async (req, res) => {
  try {
    // Get overview data
    const totalPurchases = await prisma.purchase.count();
    const totalRevenue = await prisma.purchase.aggregate({
      where: { paymentStatus: 'paid' },
      _sum: { price: true }
    });
    const successfulTransactions = await prisma.purchase.count({
      where: { transactionStatus: 'completed' }
    });
    const failedTransactions = await prisma.purchase.count({
      where: { transactionStatus: 'failed' }
    });

    // Get recent transactions
    const recentTransactions = await prisma.purchase.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' }
    });

    res.render('admin/dashboard', {
      totalPurchases,
      totalRevenue: totalRevenue._sum.price || 0,
      successfulTransactions,
      failedTransactions,
      recentTransactions
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.render('admin/dashboard', {
      error: 'Failed to load dashboard data'
    });
  }
};

/**
 * Integration Settings - GET
 */
const getIntegrationSettings = async (req, res) => {
  try {
    const digiflazz = await prisma.digiflazzIntegration.findFirst();
    const dompetx = await prisma.dompetxIntegration.findFirst();

    res.render('admin/integration-settings', {
      digiflazz,
      dompetx
    });
  } catch (error) {
    console.error('Get integration settings error:', error);
    res.render('admin/integration-settings', {
      error: 'Failed to load integration settings'
    });
  }
};

/**
 * Update Digiflazz Integration
 */
const updateDigiflazzIntegration = async (req, res) => {
  try {
    const { username, apiKey, keyWebhooks, isActive } = req.body;

    if (!username || !apiKey) {
      return res.json({
        success: false,
        message: 'Username and API Key are required'
      });
    }

    let digiflazz = await prisma.digiflazzIntegration.findFirst();

    if (!digiflazz) {
      digiflazz = await prisma.digiflazzIntegration.create({
        data: {
          username,
          apiKey,
          sign: keyWebhooks || null,
          isActive: isActive !== 'off'
        }
      });
    } else {
      digiflazz = await prisma.digiflazzIntegration.update({
        where: { id: digiflazz.id },
        data: {
          username,
          apiKey,
          sign: keyWebhooks || digiflazz.sign,
          isActive: isActive !== 'off'
        }
      });
    }

    // Test connection by checking balance
    try {
      const digiflazzService = new DigiflazzService(username, apiKey, keyWebhooks);
      const balance = await digiflazzService.cekSaldo();

      if (!balance || !balance.success || balance.status !== '000') {
        return res.json({
          success: false,
          message: 'Failed to verify Digiflazz credentials: ' + (balance.message || 'Unknown error')
        });
      }
    } catch (testError) {
      return res.json({
        success: false,
        message: 'Failed to connect to Digiflazz: ' + testError.message
      });
    }

    res.json({
      success: true,
      message: 'Digiflazz integration updated successfully'
    });
  } catch (error) {
    console.error('Update Digiflazz error:', error);
    res.json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Update Dompetx Integration
 */
const updateDompetxIntegration = async (req, res) => {
  try {
    const { apiKey, isActive } = req.body;

    if (!apiKey) {
      return res.json({
        success: false,
        message: 'API Key required'
      });
    }

    let dompetx = await prisma.dompetxIntegration.findFirst();

    if (!dompetx) {
      dompetx = await prisma.dompetxIntegration.create({
        data: {
          apiKey,
          isActive: isActive !== 'off'
        }
      });
    } else {
      dompetx = await prisma.dompetxIntegration.update({
        where: { id: dompetx.id },
        data: {
          apiKey,
          isActive: isActive !== 'off'
        }
      });
    }

    // Test connection
    try {
      const dompetxService = new DompetxService(apiKey);
      const methods = await dompetxService.getPaymentMethods();

      if (!methods) {
        return res.json({
          success: false,
          message: 'Failed to verify Dompetx credentials'
        });
      }
    } catch (testError) {
      return res.json({
        success: false,
        message: 'Failed to connect to Dompetx: ' + testError.message
      });
    }

    res.json({
      success: true,
      message: 'Dompetx integration updated successfully'
    });
  } catch (error) {
    console.error('Update Dompetx error:', error);
    res.json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Product Management - GET
 */
const getProducts = async (req, res) => {
  try {
    const products = await prisma.productMapping.findMany({
      orderBy: { createdAt: 'desc' }
    });

    res.render('admin/product-management', {
      products
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.render('admin/product-management', {
      error: 'Failed to load products'
    });
  }
};

/**
 * Add Product (Pascabayar dengan SKU Digiflazz)
 */
const addProduct = async (req, res) => {
  try {
    const { kodebayarCode, productName, digiflazzProductId, digiflazzCategory, price } = req.body;

    if (!kodebayarCode || !productName || !digiflazzProductId || !price) {
      return res.json({
        success: false,
        message: 'Kode Kodebayar, Nama Produk, SKU Digiflazz, dan Harga wajib diisi'
      });
    }

    const existing = await prisma.productMapping.findUnique({
      where: { kodebayarCode }
    });

    if (existing) {
      return res.json({
        success: false,
        message: 'Kode produk sudah terdaftar'
      });
    }

    await prisma.productMapping.create({
      data: {
        kodebayarCode,
        productName,
        digiflazzProductId,
        digiflazzCategory: digiflazzCategory || '',
        price: parseInt(price),
        isActive: true
      }
    });

    res.json({
      success: true,
      message: 'Produk pascabayar berhasil ditambahkan'
    });
  } catch (error) {
    console.error('Add product error:', error);
    res.json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Update Product (Pascabayar)
 */
const updateProduct = async (req, res) => {
  try {
    const { id, productName, digiflazzProductId, digiflazzCategory, price, isActive } = req.body;

    if (!id || !productName || !digiflazzProductId || !price) {
      return res.json({
        success: false,
        message: 'Nama Produk, SKU Digiflazz, dan Harga wajib diisi'
      });
    }

    await prisma.productMapping.update({
      where: { id: parseInt(id) },
      data: {
        productName,
        digiflazzProductId,
        digiflazzCategory: digiflazzCategory || '',
        price: parseInt(price),
        isActive: isActive !== 'off'
      }
    });

    res.json({
      success: true,
      message: 'Produk pascabayar berhasil diperbarui'
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Delete Product
 */
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.productMapping.delete({
      where: { id: parseInt(id) }
    });

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.json({
      success: false,
      message: error.message
    });
  }
};

/**
 * View Transactions
 */
const getTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      prisma.purchase.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          transactions: {
            take: 1,
            orderBy: { createdAt: 'desc' }
          }
        }
      }),
      prisma.purchase.count()
    ]);

    const totalPages = Math.ceil(total / limit);

    res.render('admin/transactions', {
      transactions,
      currentPage: page,
      totalPages,
      total
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.render('admin/transactions', {
      error: 'Failed to load transactions'
    });
  }
};

/**
 * View Transaction Detail
 */
const getTransactionDetail = async (req, res) => {
  try {
    const { id } = req.params;

    const purchase = await prisma.purchase.findUnique({
      where: { id },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!purchase) {
      return res.status(404).render('admin/transaction-detail', {
        error: 'Transaction not found'
      });
    }

    res.render('admin/transaction-detail', {
      transaction: purchase
    });
  } catch (error) {
    console.error('Get transaction detail error:', error);
    res.status(500).render('admin/transaction-detail', {
      error: 'Failed to load transaction detail'
    });
  }
};

/**
 * Sales Data/Analytics
 */
const getSalesData = async (req, res) => {
  try {
    // Get date range
    const days = req.query.days || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get sales data
    const sales = await prisma.purchase.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
        paymentStatus: 'paid'
      },
      _count: { id: true },
      _sum: { price: true },
      orderBy: { createdAt: 'asc' }
    });

    // Get summary
    const summary = await prisma.purchase.aggregate({
      where: {
        createdAt: { gte: startDate },
        paymentStatus: 'paid'
      },
      _count: { id: true },
      _sum: { price: true }
    });

    // Get top products
    const topProducts = await prisma.purchase.groupBy({
      by: ['productCode'],
      where: {
        createdAt: { gte: startDate },
        paymentStatus: 'paid'
      },
      _count: { id: true },
      _sum: { price: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10
    });

    res.render('admin/sales-data', {
      sales,
      summary,
      topProducts,
      days
    });
  } catch (error) {
    console.error('Get sales data error:', error);
    res.render('admin/sales-data', {
      error: 'Failed to load sales data'
    });
  }
};

/**
 * Get Digiflazz Balance
 * POST /admin/api/digiflazz/balance
 */
const getDigiflazzBalance = async (req, res) => {
  try {
    const digiflazzConfig = await prisma.digiflazzIntegration.findFirst({
      where: { isActive: true }
    });

    if (!digiflazzConfig) {
      return res.json({
        success: false,
        message: 'Digiflazz integration not configured'
      });
    }

    const digiflazzService = new DigiflazzService(
      digiflazzConfig.username,
      digiflazzConfig.apiKey,
      digiflazzConfig.sign
    );

    const balanceResponse = await digiflazzService.cekSaldo();

    if (!balanceResponse.success) {
      return res.json({
        success: false,
        message: balanceResponse.message || 'Failed to get balance'
      });
    }

    res.json({
      success: true,
      data: {
        balance: balanceResponse.data?.deposit || balanceResponse.data?.saldo || 0,
        formattedBalance: new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR'
        }).format(balanceResponse.data?.deposit || balanceResponse.data?.saldo || 0)
      }
    });
  } catch (error) {
    console.error('Get Digiflazz balance error:', error);
    res.json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Get Digiflazz Price List
 * POST /admin/api/digiflazz/pricelist
 */
const getDigiflazzPricelist = async (req, res) => {
  try {
    const digiflazzConfig = await prisma.digiflazzIntegration.findFirst({
      where: { isActive: true }
    });

    if (!digiflazzConfig) {
      return res.json({
        success: false,
        message: 'Digiflazz integration not configured'
      });
    }

    const digiflazzService = new DigiflazzService(
      digiflazzConfig.username,
      digiflazzConfig.apiKey,
      digiflazzConfig.sign
    );

    const pricelistResponse = await digiflazzService.daftarHarga();

    if (!pricelistResponse.success) {
      return res.json({
        success: false,
        message: pricelistResponse.message || 'Failed to get pricelist'
      });
    }

    res.json({
      success: true,
      data: pricelistResponse.data
    });
  } catch (error) {
    console.error('Get Digiflazz pricelist error:', error);
    res.json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  getLoginPage,
  handleLogin,
  handleLogout,
  getDashboard,
  getIntegrationSettings,
  getDigiflazzBalance,
  getDigiflazzPricelist,
  updateDigiflazzIntegration,
  updateDompetxIntegration,
  getProducts,
  addProduct,
  updateProduct,
  deleteProduct,
  getTransactions,
  getTransactionDetail,
  getSalesData
};
