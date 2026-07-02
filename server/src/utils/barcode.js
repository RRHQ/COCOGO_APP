const JsBarcode = require('jsbarcode');
const { createCanvas } = require('canvas');

/**
 * Generate barcode sebagai PNG image
 * @param {string} code - Kode untuk barcode
 * @returns {Promise<Buffer>} Buffer PNG image
 */
async function generateBarcode(code) {
  try {
    const canvas = createCanvas(300, 100);

    JsBarcode(canvas, code, {
      format: 'CODE128',
      width: 2,
      height: 50,
      displayValue: true,
      fontSize: 14,
      margin: 10
    });

    return canvas.toBuffer('image/png');
  } catch (error) {
    throw new Error(`Failed to generate barcode: ${error.message}`);
  }
}

/**
 * Generate barcode sebagai SVG
 * @param {string} code - Kode untuk barcode
 * @returns {string} SVG string
 */
function generateBarcodeSVG(code) {
  try {
    let svgString = '';

    JsBarcode(code, {
      format: 'CODE128',
      width: 2,
      height: 50,
      displayValue: true,
      fontSize: 14,
      margin: 10,
      renderer: {
        drawRect: (x, y, width, height, color) => {
          svgString += `<rect x="${x}" y="${y}" width="${width}" height="${height}" style="fill:${color}" />`;
        },
        drawText: (x, y, text, fontSize) => {
          svgString += `<text x="${x}" y="${y}" font-size="${fontSize}" text-anchor="middle">${text}</text>`;
        },
        drawSVG: (element) => {
          svgString = element;
        }
      }
    });

    return svgString;
  } catch (error) {
    throw new Error(`Failed to generate barcode SVG: ${error.message}`);
  }
}

module.exports = {
  generateBarcode,
  generateBarcodeSVG
};
