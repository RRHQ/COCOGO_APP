const cheerio = require('cheerio');

/**
 * Parse daftar produk dari HTML response
 * @param {string} htmlContent - HTML content dari response
 * @returns {Array} Array of product objects
 */
function parseProducts(htmlContent) {
  const $ = cheerio.load(htmlContent);
  const products = [];

  $('.list_produk').each((i, el) => {
    const item = $(el);

    const title = item
      .find('.product-title')
      .first()
      .text()
      .replace(/\s+/g, ' ')
      .trim();

    const modalTarget = item.find('.card').attr('data-target') || '';
    const modal = $(modalTarget);

    let description = modal
      .find('.card.card-warning.card-outline.pt-1 .card-body')
      .first()
      .text()
      .replace(/\s+/g, ' ')
      .trim();

    if (!description) {
      description = modal
        .find('.card.card-danger.card-outline.pt-1 .card-body')
        .first()
        .text()
        .replace(/\s+/g, ' ')
        .trim();
    }

    const productInfo = {};
    modal.find('.products-list .item').each((x, li) => {
      const text = $(li)
        .text()
        .replace(/\s+/g, ' ')
        .trim();

      if (text.includes('Tujuan')) {
        productInfo.destination = text.replace('Tujuan', '').trim();
      }
      if (text.includes('Masa Aktif')) {
        productInfo.activePeriod = text.replace('Masa Aktif', '').trim();
      }
      if (text.includes('Harga')) {
        productInfo.price = text.replace('Harga', '').trim();
      }
    });

    const details = [];
    modal
      .find('[id^="detail_"] .products-list .item')
      .each((x, li) => {
        const text = $(li)
          .text()
          .replace(/\s+/g, ' ')
          .trim();
        if (text) {
          details.push(text);
        }
      });

    let terms = modal
      .find('[id^="terms_"] .card-body')
      .first()
      .text()
      .replace(/\s+/g, ' ')
      .trim();

    if (!terms) {
      terms = description;
    }

    const orderBtn = modal.find('button[onclick^="order"]');
    const onclickAttr = orderBtn.attr('onclick') || '';
    let params = [];

    const match = onclickAttr.match(/order\((.+)\)/);
    if (match) {
      params = match[1]
        .split(',')
        .map(v => v.trim().replace(/^'/, '').replace(/'$/, ''));
    }

    products.push({
      title,
      description,
      details,
      terms,
      productInfo,
      orderParameters: {
        productCode: params[0] || '',
        referenceCode: params[2] || '',
        menuId: params[3] || ''
      }
    });
  });

  return products;
}

/**
 * Parse daftar kategori/menu dari HTML response
 * @param {string} htmlContent - HTML content dari response
 * @returns {Array} Array of category objects {id, name}
 */
function parseCategories(htmlContent) {
  const $ = cheerio.load(htmlContent);
  const categories = [];

  $('li.nav-item').each((i, el) => {
    const item = $(el);
    const onclickAttr = item.attr('onclick');

    if (onclickAttr) {
      const match = onclickAttr.match(/select_menu\('([^']+)'\)/);
      if (match) {
        const categoryId = match[1];
        const categoryName = item.find('a.nav-link').text().trim();

        if (categoryName) {
          categories.push({
            id: categoryId,
            name: categoryName
          });
        }
      }
    }
  });

  return categories;
}

/**
 * Parse status order dari HTML response
 * @param {string} htmlContent - HTML content dari response
 * @returns {Object} Order status data
 */
function parseOrderStatus(htmlContent) {
  const $ = cheerio.load(htmlContent);

  const orderStatus = {
    productName: '',
    destination: '',
    price: '',
    status: ''
  };

  $('.products-list.product-list-in-card .item').each((i, el) => {
    const item = $(el);
    const titleText = item.find('.product-title').text().trim();
    const valueText = item.find('.float-right').text().trim();

    if (titleText.includes('Nama Produk')) {
      orderStatus.productName = valueText;
    }
    if (titleText.includes('Tujuan')) {
      orderStatus.destination = valueText;
    }
    if (titleText.includes('Harga')) {
      orderStatus.price = valueText;
    }
    if (titleText.includes('Status')) {
      const badgeText = item.find('.badge').text().trim();
      orderStatus.status = badgeText;
    }
  });

  return orderStatus;
}

module.exports = {
  parseProducts,
  parseCategories,
  parseOrderStatus
};