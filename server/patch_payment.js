const fs = require('fs');
const path = '/home/cavathaeon/OTRVUE/kodebayar/src/controllers/payment.controller.js';
let content = fs.readFileSync(path, 'utf8');

// Replace productId with productCode in initiatePayment
content = content.replace(
  /const { code, productId } = req\.method === 'GET' \? req\.query : req\.body;/g,
  "const { code, productCode } = req.method === 'GET' ? req.query : req.body;"
);

content = content.replace(
  /if \(!productId\) {[\s\S]*?message: 'ID Produk \(productId\) wajib diisi'[\s\S]*?}\n\s*}/g,
  `if (!productCode) {
      return res.status(400).json({
        success: false,
        message: 'Kode Produk (productCode) wajib diisi'
      });
    }`
);

content = content.replace(
  /const productMapping = await prisma\.productMapping\.findUnique\({\s*where: { id: parseInt\(productId\) }\s*}\);/g,
  `const productMapping = await prisma.productMapping.findUnique({
      where: { kodebayarCode: productCode }
    });`
);

content = content.replace(
  /productId: productId,/g,
  "productCode: productCode,"
);

fs.writeFileSync(path, content);
console.log('Payment controller patched successfully');
