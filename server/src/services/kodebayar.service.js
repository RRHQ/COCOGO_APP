const axios = require('../config/axios');
const { parseProducts, parseCategories, parseOrderStatus } = require('../utils/parse');

/**
 * Fetch both categories and products dari server kodebayar dalam satu request
 * @param {Object} params - Parameters
 * @param {string} params.provider - Provider name
 * @param {string} params.phoneNumber - Phone number
 * @param {string} params.referer - Referer path
 * @param {string} params.categoryId - Category/menu ID (optional, untuk fetch products)
 * @returns {Promise<Object>} Object containing both categories and products
 */
async function fetchCategoriesAndProducts({
  provider,
  phoneNumber,
  referer,
  categoryId = ''
}) {
  try {
    const response = await axios({
      method: 'POST',
      url: `https://kodebayar.web.id/home/search_page?provider=${provider}`,
      headers: {
        referer: `https://kodebayar.web.id/${referer}`
      },
      data: new URLSearchParams({
        nohp: phoneNumber,
        menu_id: categoryId,
        ci_csrf_token: ''
      }).toString()
    });

    const htmlContent = Buffer.from(response.data).toString('utf8');
    const jsonData = JSON.parse(htmlContent);

    return {
      categories: parseCategories(jsonData.menu || ''),
      products: parseProducts(jsonData.isi || '')
    };
  } catch (error) {
    throw new Error(`Failed to fetch categories and products: ${error.message}`);
  }
}

/**
 * Fetch product list dari server kodebayar
 * @param {Object} params - Parameters
 * @param {string} params.provider - Provider name
 * @param {string} params.phoneNumber - Phone number
 * @param {string} params.categoryId - Category/menu ID
 * @param {string} params.referer - Referer path
 * @returns {Promise<Array>} List of products
 */
async function fetchProducts({
  provider,
  phoneNumber,
  categoryId,
  referer
}) {
  try {
    const data = await fetchCategoriesAndProducts({
      provider,
      phoneNumber,
      referer,
      categoryId
    });

    return data.products;
  } catch (error) {
    throw new Error(`Failed to fetch products: ${error.message}`);
  }
}

/**
 * Fetch category list dari server kodebayar
 * @param {Object} params - Parameters
 * @param {string} params.provider - Provider name
 * @param {string} params.phoneNumber - Phone number
 * @param {string} params.referer - Referer path
 * @returns {Promise<Array>} List of categories
 */
async function fetchCategories({
  provider,
  phoneNumber,
  referer
}) {
  try {
    const data = await fetchCategoriesAndProducts({
      provider,
      phoneNumber,
      referer
    });

    return data.categories;
  } catch (error) {
    throw new Error(`Failed to fetch categories: ${error.message}`);
  }
}

/**
 * Create product order
 * @param {Object} params - Parameters
 * @param {string} params.provider - Provider name
 * @param {string} params.phoneNumber - Phone number
 * @param {string} params.productCode - Product code
 * @param {string} params.referenceCode - Reference/unique code
 * @param {string} params.categoryId - Category/menu ID
 * @returns {Promise<Object>} Order response
 */
async function createOrder({
  provider,
  phoneNumber,
  productCode,
  referenceCode,
  categoryId
}) {
  try {
    const response = await axios({
      method: 'POST',
      url: `https://kodebayar.web.id/home/inquiry_page?provider=${provider}`,
      data: {
        nohp: phoneNumber,
        kode: productCode,
        id: referenceCode,
        menu_id: categoryId
      }
    });

    const htmlContent = Buffer.from(response.data).toString('utf8');
    return JSON.parse(htmlContent);
  } catch (error) {
    throw new Error(`Failed to create order: ${error.message}`);
  }
}

/**
 * Fetch order status details
 * @param {Object} params - Parameters
 * @param {string} params.paymentCode - Payment/order code
 * @param {string} params.referer - Referer path
 * @returns {Promise<Object>} Order status data
 */
async function fetchOrderStatus({
  paymentCode,
  referer
}) {
  try {
    const response = await axios({
      method: 'GET',
      url: `https://kodebayar.web.id/${referer}/order/${paymentCode}`,
      headers: {
        referer: `https://kodebayar.web.id/${referer}`
      }
    });

    const htmlContent = Buffer.from(response.data).toString('utf8');
    return parseOrderStatus(htmlContent);
  } catch (error) {
    throw new Error(`Failed to fetch order status: ${error.message}`);
  }
}

module.exports = {
  fetchCategoriesAndProducts,
  fetchProducts,
  fetchCategories,
  createOrder,
  fetchOrderStatus
};