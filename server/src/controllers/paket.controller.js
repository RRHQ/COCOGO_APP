const { PrismaClient } = require('@prisma/client');
const {
  fetchCategoriesAndProducts,
  fetchProducts,
  fetchCategories,
  createOrder,
  fetchOrderStatus
} = require('../services/kodebayar.service');
const websocketHelper = require('../utils/websocket.helper');

const prisma = new PrismaClient();

/**
 * Validation helper
 */
function validateRequiredFields(fields, data) {
  for (const field of fields) {
    if (!data[field]) {
      return {
        valid: false,
        missingField: field
      };
    }
  }
  return { valid: true };
}

/**
 * Standard error response
 */
function errorResponse(message, statusCode = 400) {
  return {
    success: false,
    message,
    statusCode
  };
}

/**
 * Get products and categories together
 * @route GET /api/products-categories
 */
async function getProductsAndCategories(req, res) {
  try {
    let { provider, phoneNumber, categoryId, referer } = req.query;
    referer = referer || provider?.toLowerCase();

    const validation = validateRequiredFields(
      ['provider', 'phoneNumber'],
      { provider, phoneNumber }
    );

    if (!validation.valid) {
      return res.status(400).json(
        errorResponse(`${validation.missingField} is required`)
      );
    }

    const data = await fetchCategoriesAndProducts({
      provider,
      phoneNumber,
      referer,
      categoryId: categoryId || ''
    });

    return res.json({
      success: true,
      data: {
        categories: {
          count: data.categories.length,
          items: data.categories
        },
        products: {
          count: data.products.length,
          items: data.products
        }
      }
    });
  } catch (error) {
    console.error('Error fetching products and categories:', error);
    return res.status(500).json(
      errorResponse(error.message || 'Failed to fetch products and categories', 500)
    );
  }
}

/**
 * Get list of products/packages
 * @route GET /api/products
 */
async function getProducts(req, res) {
  try {
    let { provider, phoneNumber, categoryId, referer } = req.query;
    referer = referer || provider?.toLowerCase();

    const validation = validateRequiredFields(
      ['provider', 'phoneNumber', 'categoryId'],
      { provider, phoneNumber, categoryId }
    );

    if (!validation.valid) {
      return res.status(400).json(
        errorResponse(`${validation.missingField} is required`)
      );
    }

    const products = await fetchProducts({
      provider,
      phoneNumber,
      categoryId,
      referer
    });

    return res.json({
      success: true,
      data: {
        count: products.length,
        items: products
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return res.status(500).json(
      errorResponse(error.message || 'Failed to fetch products', 500)
    );
  }
}

/**
 * Get list of categories/menus
 * @route GET /api/categories
 */
async function getCategories(req, res) {
  try {
    let { provider, phoneNumber, referer } = req.query;
    referer = referer || provider?.toLowerCase();

    const validation = validateRequiredFields(
      ['provider', 'phoneNumber'],
      { provider, phoneNumber }
    );

    if (!validation.valid) {
      return res.status(400).json(
        errorResponse(`${validation.missingField} is required`)
      );
    }

    const categories = await fetchCategories({
      provider,
      phoneNumber,
      referer
    });

    return res.json({
      success: true,
      data: {
        count: categories.length,
        items: categories
      }
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return res.status(500).json(
      errorResponse(error.message || 'Failed to fetch categories', 500)
    );
  }
}

/**
 * Create new order - simpan ke database + emit ke dashboard
 * @route POST /api/orders
 */
async function createNewOrder(req, res) {
  try {
    let {
      provider,
      phoneNumber,
      productCode,
      referenceCode,
      categoryId,
      referer
    } = req.body;
    referer = referer || provider?.toLowerCase();

    const validation = validateRequiredFields(
      ['provider', 'phoneNumber', 'productCode', 'referenceCode', 'categoryId'],
      { provider, phoneNumber, productCode, referenceCode, categoryId }
    );

    if (!validation.valid) {
      return res.status(400).json(
        errorResponse(`${validation.missingField} is required`)
      );
    }

    // Cek apakah ada product mapping Digiflazz untuk produk ini
    const productMapping = await prisma.productMapping.findUnique({
      where: { kodebayarCode: productCode }
    });

    if (!productMapping) {
      return res.status(400).json(
        errorResponse('Produk Digiflazz belum dikonfigurasi untuk kode produk ini. Hubungi admin.')
      );
    }

    if (!productMapping.isActive) {
      return res.status(400).json(
        errorResponse('Produk tidak aktif. Hubungi admin.')
      );
    }

    // Buat order di Kodebayar
    const orderResponse = await createOrder({
      provider,
      phoneNumber,
      productCode,
      referenceCode,
      categoryId
    });

    // Ambil kode bayar dari response
    const kodeBayar = orderResponse.kode_bayar;

    let orderDetail = {
      paymentCode: kodeBayar,
      barcodeUrl: kodeBayar ? `/api/barcode/${kodeBayar}` : null
    };

    // Fetch detail order status dari Kodebayar
    if (kodeBayar) {
      try {
        const statusData = await fetchOrderStatus({
          paymentCode: kodeBayar,
          referer
        });
        orderDetail = { ...orderDetail, ...statusData };
      } catch (err) {
        console.warn('Warning: Could not fetch order status:', err.message);
      }
    }

    // Simpan order ke database
    if (kodeBayar) {
      try {
        const existingPurchase = await prisma.purchase.findUnique({
          where: { refererCode: kodeBayar }
        });

        if (!existingPurchase) {
          const purchase = await prisma.purchase.create({
            data: {
              refererCode: kodeBayar,
              productCode: productCode,
              price: productMapping.price,
              paymentStatus: 'pending',
              transactionStatus: 'pending',
              customerData: JSON.stringify({
                provider,
                phoneNumber,
                productCode,
                referenceCode,
                categoryId,
                productName: productMapping.productName,
                digiflazzProductId: productMapping.digiflazzProductId,
                orderDetail
              })
            }
          });

          // Emit ke dashboard real-time
          websocketHelper.emitNewTransaction(purchase);
          websocketHelper.refreshDashboardStats();
        }
      } catch (dbErr) {
        // Log error tapi jangan gagalkan response ke user
        console.error('Warning: Failed to save order to database:', dbErr.message);
      }
    }

    return res.json({
      success: true,
      data: orderDetail
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(500).json(
      errorResponse(error.message || 'Failed to create order', 500)
    );
  }
}

/**
 * Get order by payment code
 * @route GET /api/orders/:referer
 */
async function getOrderByCode(req, res) {
  try {
    const { referer } = req.params;
    const { code } = req.query;

    if (!code) {
      return res.status(400).json(
        errorResponse('code is required')
      );
    }

    const orderStatus = await fetchOrderStatus({
      paymentCode: code,
      referer
    });

    return res.json({
      success: true,
      data: orderStatus
    });

  } catch (error) {
    console.error('Error fetching order status:', error);
    return res.status(500).json(
      errorResponse(error.message || 'Failed to fetch order status', 500)
    );
  }
}

module.exports = {
  getProductsAndCategories,
  getProducts,
  getCategories,
  createNewOrder,
  getOrderByCode
};
