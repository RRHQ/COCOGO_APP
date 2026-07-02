const { PrismaClient } = require('@prisma/client');
const DompetxService = require('../services/dompetx.service');
const DigiflazzService = require('../services/digiflazz.service');
const { fetchOrderStatus } = require('../services/kodebayar.service');
const websocketHelper = require('../utils/websocket.helper');

const prisma = new PrismaClient();

/**
 * Create payment link/initiate payment
 * GET /payment?code=<order-code>&productCode=<product-code-from-kodebayar>
 * OR POST /payment with {code, productCode}
 */
const initiatePayment = async (req, res) => {
  try {
    // Support both GET and POST
    const { code, productCode } = req.method === 'GET' ? req.query : req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Kode pesanan (code) wajib diisi'
      });
    }

    if (!productCode) {
      return res.status(400).json({
        success: false,
        message: 'Kode Produk (productCode) wajib diisi'
      });
    }

    // Get product mapping by Kodebayar product code
    const productMapping = await prisma.productMapping.findUnique({
      where: { kodebayarCode: productCode }
    });

    if (!productMapping) {
      return res.status(404).json({
        success: false,
        message: 'Produk Digiflazz untuk kode produk ini belum dikonfigurasi. Silakan hubungi admin.'
      });
    }

    if (!productMapping.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Produk tidak aktif'
      });
    }

    // Get order data from Kodebayar
    const orderData = await fetchOrderStatus({
      paymentCode: code,
      referer: productMapping.digiflazzCategory?.toLowerCase() || 'pascabayar'
    });

    if (!orderData) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan di Kodebayar'
      });
    }

    const kodebayarData = orderData;
    const price = productMapping.price;

    if (price <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Harga produk tidak valid'
      });
    }

    // Get Dompetx integration settings
    const dompetxConfig = await prisma.dompetxIntegration.findFirst({
      where: { isActive: true }
    });

    if (!dompetxConfig) {
      return res.status(500).json({
        success: false,
        message: 'Dompetx integration not configured'
      });
    }

    // Check if purchase already exists
    let purchase = await prisma.purchase.findUnique({
      where: { refererCode: code }
    });

    if (purchase && purchase.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Order already paid'
      });
    }

    // Initialize Dompetx service
    const dompetxService = new DompetxService(dompetxConfig.apiKey);

    // Create transaction in Dompetx
    const dompetxResponse = await dompetxService.createTransaction({
      method: 'QRIS',
      amount: price,
      reference: code
    });

    if (!dompetxResponse || dompetxResponse.success !== true) {
      return res.status(500).json({
        success: false,
        message: 'Failed to create payment transaction'
      });
    }

    // Save or update purchase record
    if (!purchase) {
      purchase = await prisma.purchase.create({
        data: {
          refererCode: code,
          productCode: productMapping.kodebayarCode,
          price: price,
          paymentStatus: 'pending',
          transactionStatus: 'pending',
          customerData: JSON.stringify({
            ...kodebayarData,
            productCode: productCode,
            digiflazzProductId: productMapping.digiflazzProductId
          }),
          dompetxTransactionId: dompetxResponse.data?.id,
          dompetxPaymentId: dompetxResponse.data?.id,
          dompetxQrData: JSON.stringify(dompetxResponse.data?.qrData || {})
        }
      });
    } else {
      purchase = await prisma.purchase.update({
        where: { id: purchase.id },
        data: {
          paymentStatus: 'pending',
          transactionStatus: 'pending',
          dompetxTransactionId: dompetxResponse.data?.id,
          dompetxPaymentId: dompetxResponse.data?.id,
          dompetxQrData: JSON.stringify(dompetxResponse.data?.qrData || {})
        }
      });
    }

    // Save payment transaction
    await prisma.paymentTransaction.create({
      data: {
        purchaseId: purchase.id,
        dompetxPaymentId: dompetxResponse.data?.id,
        amount: price,
        currency: 'IDR',
        status: 'pending',
        method: 'QRIS',
        paymentData: JSON.stringify(dompetxResponse.data)
      }
    });

    // Emit new transaction event and refresh dashboard stats
    websocketHelper.emitNewTransaction(purchase);
    websocketHelper.refreshDashboardStats();

    return res.json({
      success: true,
      message: 'Payment initiated successfully',
      data: {
        purchaseId: purchase.id,
        paymentLink: dompetxResponse.data?.qrData?.qrImage,
        qrString: dompetxResponse.data?.qrData?.qrString,
        amount: price,
        expiresAt: dompetxResponse.data?.expiresAt,
        transactionId: dompetxResponse.data?.id
      }
    });
  } catch (error) {
    console.error('Payment initiation error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Handle Dompetx webhook
 * POST /payment/webhook
 */
const handlePaymentWebhook = async (req, res) => {
  try {
    const timestamp = req.headers['x-dompay-timestamp'];
    const signature = req.headers['x-dompay-signature'];
    const rawBody = JSON.stringify(req.body);

    // Get Dompetx config for signature verification
    const dompetxConfig = await prisma.dompetxIntegration.findFirst({
      where: { isActive: true }
    });

    if (!dompetxConfig) {
      return res.status(500).json({
        success: false,
        message: 'Dompetx integration not configured'
      });
    }

    // Verify webhook signature
    const dompetxService = new DompetxService(dompetxConfig.apiKey);
    const isValid = dompetxService.verifyWebhookSignature(timestamp, rawBody, signature);

    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid webhook signature'
      });
    }

    const webhookData = req.body;
    const paymentId = webhookData.data?.id;
    const paymentStatus = webhookData.data?.status;

    if (!paymentId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook data'
      });
    }

    // Find and update payment transaction
    const paymentTx = await prisma.paymentTransaction.findUnique({
      where: { dompetxPaymentId: paymentId }
    });

    if (!paymentTx) {
      return res.status(404).json({
        success: false,
        message: 'Payment transaction not found'
      });
    }

    // Update payment transaction status
    await prisma.paymentTransaction.update({
      where: { id: paymentTx.id },
      data: {
        status: paymentStatus,
        webhookReceived: true,
        webhookReceivedAt: new Date()
      }
    });

    // Get purchase record
    const purchase = await prisma.purchase.findUnique({
      where: { id: paymentTx.purchaseId }
    });

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    // If payment is successful, process with Digiflazz
    if (paymentStatus === 'paid') {
      // Update purchase payment status
      await prisma.purchase.update({
        where: { id: purchase.id },
        data: {
          paymentStatus: 'paid',
          paidAt: new Date(),
          dompetxStatus: 'paid'
        }
      });

      // Emit payment status update via WebSocket
      websocketHelper.emitPaymentStatusUpdate(purchase.id, 'paid', purchase);

      // Get Digiflazz config for crediting/topup to Kodebayar
      const digiflazzConfig = await prisma.digiflazzIntegration.findFirst({
        where: { isActive: true }
      });

      if (digiflazzConfig) {
        try {
          // Initialize Digiflazz service
          const digiflazzService = new DigiflazzService(
            digiflazzConfig.username,
            digiflazzConfig.apiKey,
            digiflazzConfig.sign
          );

          // Parse customer data to get product info
          let customerData = {};
          try {
            customerData = JSON.parse(purchase.customerData || '{}');
          } catch (e) {
            console.error('Error parsing customer data:', e);
          }

          const digiflazzProductId = customerData.digiflazzProductId;

          if (digiflazzProductId) {
            // Create Digiflazz transaction with correct SKU
            const digiflazzResponse = await digiflazzService.createTransaction({
              buyerSkuCode: digiflazzProductId,
              customerNo: purchase.refererCode,
              refId: purchase.id.toString()
            });

            if (digiflazzResponse.success && digiflazzResponse.status === '000') {
              await prisma.purchase.update({
                where: { id: purchase.id },
                data: {
                  transactionStatus: 'completed',
                  digiflazzTransactionId: digiflazzResponse.data?.ref_id || purchase.id,
                  digiflazzStatus: 'success',
                  digiflazzSN: digiflazzResponse.data?.sn || digiflazzResponse.data?.serial_number,
                  completedAt: new Date()
                }
              });
              websocketHelper.emitTransactionUpdate(await prisma.purchase.findUnique({ where: { id: purchase.id } }));
            } else {
              await prisma.purchase.update({
                where: { id: purchase.id },
                data: {
                  transactionStatus: 'failed',
                  digiflazzStatus: `failed: ${digiflazzResponse.message || 'Unknown error'}`
                }
              });
              websocketHelper.emitTransactionUpdate(await prisma.purchase.findUnique({ where: { id: purchase.id } }));
            }
          } else {
            await prisma.purchase.update({
              where: { id: purchase.id },
              data: {
                transactionStatus: 'failed',
                digiflazzStatus: 'invalid_price'
              }
            });
            websocketHelper.emitTransactionUpdate(await prisma.purchase.findUnique({ where: { id: purchase.id } }));
          }
        } catch (digiflazzError) {
          console.error('Digiflazz processing error:', digiflazzError);
          await prisma.purchase.update({
            where: { id: purchase.id },
            data: {
              transactionStatus: 'failed',
              digiflazzStatus: `error: ${digiflazzError.message}`
            }
          });
          websocketHelper.emitTransactionUpdate(await prisma.purchase.findUnique({ where: { id: purchase.id } }));
        }
      }
    } else if (paymentStatus === 'failed' || paymentStatus === 'cancelled') {
      // Update purchase as failed
      await prisma.purchase.update({
        where: { id: purchase.id },
        data: {
          paymentStatus: 'failed',
          dompetxStatus: paymentStatus
        }
      });
      websocketHelper.emitPaymentStatusUpdate(purchase.id, paymentStatus, purchase);
    }

    // Refresh dashboard stats after any webhook processing
    websocketHelper.refreshDashboardStats();

    // Acknowledge webhook
    return res.json({
      success: true,
      message: 'Webhook processed successfully'
    });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

/**
 * Get payment status
 * GET /payment/status/:purchaseId
 */
const getPaymentStatus = async (req, res) => {
  try {
    const { purchaseId } = req.params;

    const purchase = await prisma.purchase.findUnique({
      where: { id: purchaseId }
    });

    if (!purchase) {
      return res.status(404).json({
        success: false,
        message: 'Purchase not found'
      });
    }

    return res.json({
      success: true,
      data: {
        purchaseId: purchase.id,
        refererCode: purchase.refererCode,
        paymentStatus: purchase.paymentStatus,
        transactionStatus: purchase.transactionStatus,
        amount: purchase.price,
        paidAt: purchase.paidAt,
        completedAt: purchase.completedAt,
        digiflazzSN: purchase.digiflazzSN
      }
    });
  } catch (error) {
    console.error('Get payment status error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  initiatePayment,
  handlePaymentWebhook,
  getPaymentStatus
};
