const axios = require('axios');
const crypto = require('crypto');

class DompetxService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.dompetx.com/v1';
  }

  /**
   * Generate signature for Dompetx API requests
   */
  generateSignature(timestamp, body) {
    const signatureData = timestamp + '.' + body;
    return crypto
      .createHmac('sha256', this.apiKey)
      .update(signatureData)
      .digest('hex');
  }

  /**
   * Create payment transaction
   * @param {Object} params - Payment parameters
   * @param {string} params.method - Payment method (QRIS, etc)
   * @param {number} params.amount - Amount in IDR
   * @param {string} params.reference - Order reference ID
   * @returns {Promise<Object>} Transaction response
   */
  async createTransaction(params) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const body = JSON.stringify({
        method: params.method || 'QRIS',
        amount: params.amount,
        currency: 'IDR',
        reference: params.reference
      });

      const signature = this.generateSignature(timestamp, body);

      const response = await axios.post(`${this.baseURL}/payments`, body, {
        headers: {
          'X-DOMPAY-API-Key': this.apiKey,
          'X-DOMPAY-Signature': signature,
          'X-DOMPAY-Timestamp': timestamp,
          'Idempotency-Key': 'req_' + Date.now(),
          'Content-Type': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      throw new Error(`Dompetx createTransaction error: ${error.message}`);
    }
  }

  /**
   * Get available payment methods/channels
   */
  async getPaymentMethods() {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const body = '{}';
      const signature = this.generateSignature(timestamp, body);

      const response = await axios.get(`${this.baseURL}/payments/channel`, {
        headers: {
          'X-DOMPAY-API-Key': this.apiKey,
          'X-DOMPAY-Signature': signature,
          'X-DOMPAY-Timestamp': timestamp,
          'Content-Type': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      throw new Error(`Dompetx getPaymentMethods error: ${error.message}`);
    }
  }

  /**
   * Get transaction detail
   * @param {string} transactionId - Transaction ID from Dompetx
   */
  async getTransactionDetail(transactionId) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const body = '{}';
      const signature = this.generateSignature(timestamp, body);

      const response = await axios.get(
        `${this.baseURL}/payments/detail/${transactionId}`,
        {
          headers: {
            'X-DOMPAY-API-Key': this.apiKey,
            'X-DOMPAY-Signature': signature,
            'X-DOMPAY-Timestamp': timestamp,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      throw new Error(`Dompetx getTransactionDetail error: ${error.message}`);
    }
  }

  /**
   * Check transaction status
   * @param {string} transactionId - Transaction ID
   */
  async checkTransactionStatus(transactionId) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const body = '{}';
      const signature = this.generateSignature(timestamp, body);

      const response = await axios.get(
        `${this.baseURL}/payments/check-status/${transactionId}`,
        {
          headers: {
            'X-DOMPAY-API-Key': this.apiKey,
            'X-DOMPAY-Signature': signature,
            'X-DOMPAY-Timestamp': timestamp,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      throw new Error(`Dompetx checkTransactionStatus error: ${error.message}`);
    }
  }

  /**
   * Cancel transaction
   * @param {string} transactionId - Transaction ID
   */
  async cancelTransaction(transactionId) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const body = '{}';
      const signature = this.generateSignature(timestamp, body);

      const response = await axios.post(
        `${this.baseURL}/payments/cancel/${transactionId}`,
        body,
        {
          headers: {
            'X-DOMPAY-API-Key': this.apiKey,
            'X-DOMPAY-Signature': signature,
            'X-DOMPAY-Timestamp': timestamp,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data;
    } catch (error) {
      throw new Error(`Dompetx cancelTransaction error: ${error.message}`);
    }
  }

  /**
   * Verify webhook signature
   * @param {string} timestamp - X-DOMPAY-Timestamp header
   * @param {string} body - Raw request body
   * @param {string} signature - X-DOMPAY-Signature header
   */
  verifyWebhookSignature(timestamp, body, signature) {
    const expectedSignature = this.generateSignature(timestamp, body);
    return signature === expectedSignature;
  }
}

module.exports = DompetxService;
