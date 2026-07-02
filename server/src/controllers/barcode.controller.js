const { generateBarcode } = require('../utils/barcode');

/**
 * Generate barcode image
 * @route GET /api/barcode/:code
 * @param {string} code - Barcode code/value (required)
 * @returns {Buffer} PNG image buffer
 */
async function generateBarcodeImage(req, res) {
  try {
    const { code } = req.params;

    if (!code || code.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Barcode code is required'
      });
    }

    const barcodeBuffer = await generateBarcode(code);

    res.set('Content-Type', 'image/png');
    res.set('Content-Length', barcodeBuffer.length);
    res.set('Cache-Control', 'public, max-age=3600');
    res.set('ETag', `"${code}"`);

    return res.send(barcodeBuffer);
  } catch (error) {
    console.error('Error generating barcode:', error);

    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate barcode'
    });
  }
}

module.exports = {
  generateBarcodeImage
};
