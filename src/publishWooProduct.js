import { getWooClient } from './wooClient.js';

const DEFAULT_STATUS = process.env.WOOCOMMERCE_DEFAULT_STATUS || 'draft';

const TAXONOMY_ENDPOINT = {
  categories: 'products/categories',
  tags: 'products/tags',
};

async function publishWooProduct(scrapedProduct, options = {}) {
  if (!scrapedProduct) {
    throw new Error('scrapedProduct data is required');
  }

  const client = getWooClient();

  const [categoryIds, tagIds] = await Promise.all([
    ensureTerms(client, 'categories', scrapedProduct.categories),
    ensureTerms(client, 'tags', scrapedProduct.tags),
  ]);

  const payload = createProductPayload(scrapedProduct, {
    categoryIds,
    tagIds,
    status: options.status || DEFAULT_STATUS,
  });

  const { data } = await client.post('products', payload);
  return data;
}

function createProductPayload(scrapedProduct, meta) {
  const {
    name,
    price,
    descriptionHtml,
    shortDescriptionHtml,
    images,
    inventory,
  } = scrapedProduct;

  const stockStatus = mapStockStatus(inventory?.status);

  return {
    name: name || 'Unnamed product',
    type: 'simple',
    status: meta.status,
    regular_price: price?.value ? price.value.toString() : undefined,
    description: descriptionHtml || '',
    short_description: shortDescriptionHtml || '',
    images: (images || []).map((src) => ({ src })),
    categories: meta.categoryIds.map((id) => ({ id })),
    tags: meta.tagIds.map((id) => ({ id })),
    stock_status: stockStatus,
  };
}

async function ensureTerms(client, taxonomy, names = []) {
  if (!names?.length) return [];
  const endpoint = TAXONOMY_ENDPOINT[taxonomy];
  if (!endpoint) throw new Error(`Unsupported taxonomy: ${taxonomy}`);

  const ids = [];
  for (const name of names) {
    const existing = await findTerm(client, endpoint, name);
    if (existing) {
      ids.push(existing.id);
      continue;
    }
    const created = await client.post(endpoint, { name });
    ids.push(created.data.id);
  }
  return ids;
}

async function findTerm(client, endpoint, name) {
  const { data } = await client.get(endpoint, { search: name, per_page: 20 });
  return data.find(
    (item) => item.name?.toLowerCase() === name.toLowerCase()
  );
}

function mapStockStatus(status) {
  switch (status) {
    case 'in_stock':
      return 'instock';
    case 'out_of_stock':
      return 'outofstock';
    case 'preorder':
      return 'onbackorder';
    default:
      return 'instock';
  }
}

export { publishWooProduct };

