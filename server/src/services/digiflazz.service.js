const axios = require('axios');
const crypto = require('crypto');

class DigiflazzService {
  /**
   * Initialize Digiflazz Service
   * @param {string} username - Digiflazz username
   * @param {string} key - Digiflazz API key
   * @param {string} webhook - Webhook key (optional)
   */
  constructor(username, key, webhook = null) {
    this.username = username;
    this.key = key;
    this.keyWebhooks = webhook;
    this.baseURL = 'https://api.digiflazz.com/v1';
    this.timeout = 30000; // 30 seconds timeout
  }

  /**
   * Generate MD5 signature for API requests
   * @private
   * @param {string} message - Message to hash
   * @returns {string} MD5 hash in hexadecimal format
   */
  _generateSign(message) {
    return crypto
      .createHash('md5')
      .update(message)
      .digest('hex');
  }

  /**
   * Get account balance/saldo
   * API: POST /cek-saldo
   * @returns {Promise<Object>} Response from Digiflazz API
   */
  async cekSaldo() {
    try {
      const sign = this._generateSign(`${this.username}${this.key}depo`);
      const payload = {
        cmd: 'deposit',
        username: this.username,
        sign: sign
      };

      const response = await axios.post(`${this.baseURL}/cek-saldo`, payload, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return this._parseResponse(response.data);
    } catch (error) {
      throw this._parseError(error, 'cekSaldo');
    }
  }

  /**
   * Get price list of available products
   * API: POST /price-list
   * @returns {Promise<Object>} Response containing product price list
   */
  async daftarHarga() {
    try {
      const sign = this._generateSign(`${this.username}${this.key}pricelist`);
      const payload = {
        cmd: 'pricelist',
        username: this.username,
        sign: sign
      };

      const response = await axios.post(`${this.baseURL}/price-list`, payload, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return this._parseResponse(response.data);
    } catch (error) {
      throw this._parseError(error, 'daftarHarga');
    }
  }

  /**
   * Create transaction (topup/payment)
   * API: POST /transaction
   * @param {Object} params - Transaction parameters
   * @param {string} params.buyerSkuCode - Product SKU code
   * @param {string} params.customerNo - Customer phone/ID
   * @param {string} params.refId - Unique reference ID (required for webhook matching)
   * @param {string} [params.msg] - Additional message
   * @returns {Promise<Object>} Transaction response from Digiflazz
   */
  async createTransaction(params) {
    try {
      if (!params.buyerSkuCode || !params.customerNo || !params.refId) {
        throw new Error('Missing required parameters: buyerSkuCode, customerNo, refId');
      }

      const sign = this._generateSign(`${this.username}${this.key}${params.refId}`);
      const payload = {
        cmd: 'topup',
        username: this.username,
        buyer_sku_code: params.buyerSkuCode,
        customer_no: params.customerNo,
        ref_id: params.refId,
        sign: sign
      };

      if (params.msg) {
        payload.msg = params.msg;
      }

      const response = await axios.post(`${this.baseURL}/transaction`, payload, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return this._parseResponse(response.data);
    } catch (error) {
      throw this._parseError(error, 'createTransaction');
    }
  }

  /**
   * Check transaction status
   * API: POST /transaction
   * @param {string} refId - Reference ID from initial transaction
   * @returns {Promise<Object>} Transaction status
   */
  async checkTransactionStatus(refId) {
    try {
      if (!refId) {
        throw new Error('refId is required');
      }

      const sign = this._generateSign(`${this.username}${this.key}${refId}`);
      const payload = {
        cmd: 'status',
        username: this.username,
        ref_id: refId,
        sign: sign
      };

      const response = await axios.post(`${this.baseURL}/transaction`, payload, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return this._parseResponse(response.data);
    } catch (error) {
      throw this._parseError(error, 'checkTransactionStatus');
    }
  }

  /**
   * Request deposit/top-up account
   * API: POST /deposit
   * @param {number} amount - Amount to deposit (in IDR)
   * @param {string} bank - Bank code (BCA, MANDIRI, BRI, BNI)
   * @param {string} ownerName - Account owner name
   * @returns {Promise<Object>} Deposit response with bank details
   */
  async requestDeposit(amount, bank, ownerName) {
    try {
      if (!amount || !bank || !ownerName) {
        throw new Error('Missing required parameters: amount, bank, ownerName');
      }

      const sign = this._generateSign(`${this.username}${this.key}deposit`);
      const payload = {
        cmd: 'deposit',
        username: this.username,
        amount: amount,
        bank: bank,
        owner_name: ownerName,
        sign: sign
      };

      const response = await axios.post(`${this.baseURL}/deposit`, payload, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return this._parseResponse(response.data);
    } catch (error) {
      throw this._parseError(error, 'requestDeposit');
    }
  }

  /**
   * Verify webhook signature from Digiflazz
   * @param {string} payload - Raw request body as string
   * @param {string} signature - Signature from x-hub-signature header
   * @returns {boolean} True if signature is valid
   */
  verifyWebhookSignature(payload, signature) {
    if (!this.keyWebhooks) {
      throw new Error('Webhook key not configured');
    }

    const expectedSignature =
      'sha1=' +
      crypto
        .createHmac('sha1', this.keyWebhooks)
        .update(payload)
        .digest('hex');

    return signature === expectedSignature;
  }

  /**
   * Parse Digiflazz API response
   * @private
   * @param {Object} response - Response from Digiflazz API
   * @returns {Object} Parsed response
   */
  _parseResponse(response) {
    // Check for success status code (000 = success in Digiflazz API)
    if (response.status === '000' || response.rc === '00') {
      return {
        success: true,
        status: response.status || response.rc,
        data: response
      };
    }

    // Handle other status codes as errors
    return {
      success: false,
      status: response.status || response.rc,
      message: response.message || response.keterangan || 'Unknown error',
      data: response
    };
  }

  /**
   * Parse and format error response
   * @private
   * @param {Error} error - Error object
   * @param {string} methodName - Name of method that failed
   * @throws {Error} Formatted error with Digiflazz API details
   */
  _parseError(error, methodName) {
    let errorMessage = `Digiflazz ${methodName} failed: `;

    if (error.response) {
      // API returned error response
      const data = error.response.data;
      errorMessage += data.message || data.keterangan || error.response.statusText || 'Unknown API error';
      
      const err = new Error(errorMessage);
      err.status = error.response.status;
      err.code = data.status || data.rc;
      err.details = data;
      return err;
    } else if (error.request) {
      // Request made but no response
      errorMessage += 'No response from Digiflazz API';
      const err = new Error(errorMessage);
      err.code = 'NO_RESPONSE';
      return err;
    } else {
      // Error in request setup
      errorMessage += error.message;
      return new Error(errorMessage);
    }
  }
}

module.exports = DigiflazzService;
