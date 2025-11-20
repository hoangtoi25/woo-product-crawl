import axios from 'axios';
import { load } from 'cheerio';

const DEFAULT_HEADERS = {
  'user-agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
};

const CLEAN_WHITESPACE = /\s+/g;

const SELECTORS = {
  title: 'h1.product_title, .product_title, h1.entry-title',
  price: '.summary p.price, .summary .price, .product-page-price',
  stock: '.summary p.stock, .product_meta .stock',
  shortDescription:
    '.woocommerce-product-details__short-description, .product-short-description',
  description: '#tab-description, .woocommerce-Tabs-panel--description, .woocommerce-tabs .panel.entry-content',
  categories: '.product_meta .posted_in a, .product_meta .product-category a',
  tags: '.product_meta .tagged_as a, .product_meta .product-tags a',
  galleryImages:
    '.woocommerce-product-gallery__wrapper img, .product-images img, .woocommerce-product-gallery img',
  thumbnailImages: '.thumbnails img, .woocommerce-product-gallery__image img',
};

async function crawlWooProduct(url, options = {}) {
  if (!url) {
    throw new Error('Product URL is required');
  }

  const customHeaders = options.headers ?? {};
  const headers = { ...DEFAULT_HEADERS, ...customHeaders };
  const response = await axios.get(url, { headers });
  const $ = load(response.data);

  const title = cleanText($(SELECTORS.title).first().text());
  const price = parsePrice($);
  const shortDescriptionHtml = pickHtml($, SELECTORS.shortDescription);
  const descriptionHtml = pickHtml($, SELECTORS.description);
  const inventory = parseInventory($);
  const categories = extractTaxonomy($, SELECTORS.categories);
  const tags = extractTaxonomy($, SELECTORS.tags);
  const images = extractImages($);

  return {
    url,
    name: title || null,
    price,
    shortDescriptionHtml,
    descriptionHtml,
    inventory,
    categories,
    tags,
    images,
    scrapedAt: new Date().toISOString(),
  };
}

function cleanText(value) {
  if (!value) return null;
  const trimmed = value.replaceAll(CLEAN_WHITESPACE, ' ').trim();
  return trimmed.length ? trimmed : null;
}

function pickHtml($, selector) {
  const element = $(selector).first();
  if (!element?.length) return null;
  const html = $.html(element);
  return html ? html.replaceAll(/\s+\n/g, '\n').trim() : null;
}

function parsePrice($) {
  const priceText = cleanText($(SELECTORS.price).first().text());
  if (!priceText) {
    return { raw: null, value: null, currency: null };
  }

  const numericCandidate = priceText.replaceAll(/[^0-9.,]/g, '');
  const value = parseLocaleNumber(numericCandidate);
  const currencyMatch = priceText.match(/[₫$€£¥]|vnđ|vnd|usd|eur|gbp/gi);
  const currency = currencyMatch?.[0]?.toUpperCase() ?? null;

  return {
    raw: priceText,
    value,
    currency,
  };
}

function parseLocaleNumber(value) {
  if (!value) return null;
  const normalized = value.replaceAll('.', '').replaceAll(',', '.');
  const numeric = Number(normalized);
  return Number.isFinite(numeric) ? numeric : null;
}

function parseInventory($) {
  const stockText = cleanText($(SELECTORS.stock).first().text());

  if (!stockText) {
    return { status: 'unknown', text: null };
  }

  const lower = stockText.toLowerCase();
  let status = 'unknown';

  if (/(còn hàng|in stock|available)/i.test(lower)) {
    status = 'in_stock';
  } else if (/(hết hàng|out of stock|sold out)/i.test(lower)) {
    status = 'out_of_stock';
  } else if (/(đặt trước|pre-order)/i.test(lower)) {
    status = 'preorder';
  }

  return {
    status,
    text: stockText,
  };
}

function extractTaxonomy($, selector) {
  const values = new Set();
  $(selector).each((_, element) => {
    const text = cleanText($(element).text());
    if (text) {
      values.add(text);
    }
  });
  return [...values];
}

function extractImages($) {
  const urls = new Set();

  function pushUrl(_, element) {
    const node = $(element);
    const src =
      node.attr('data-large_image') ||
      node.attr('data-src') ||
      node.attr('data-thumb') ||
      node.attr('src');

    if (src) {
      urls.add(src.trim());
    }
  }

  $(SELECTORS.galleryImages).each(pushUrl);
  $(SELECTORS.thumbnailImages).each(pushUrl);

  return [...urls];
}

export { crawlWooProduct };

