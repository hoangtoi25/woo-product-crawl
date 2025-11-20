import WooCommerceRestApiPackage from '@woocommerce/woocommerce-rest-api';

const WooCommerceRestApi =
  WooCommerceRestApiPackage?.default ?? WooCommerceRestApiPackage;

const {
  WOOCOMMERCE_STORE_URL,
  WOOCOMMERCE_CONSUMER_KEY,
  WOOCOMMERCE_CONSUMER_SECRET,
  WOOCOMMERCE_API_VERSION = 'wc/v3',
} = process.env;

function assertEnv() {
  const missing = [];
  if (!WOOCOMMERCE_STORE_URL) missing.push('WOOCOMMERCE_STORE_URL');
  if (!WOOCOMMERCE_CONSUMER_KEY) missing.push('WOOCOMMERCE_CONSUMER_KEY');
  if (!WOOCOMMERCE_CONSUMER_SECRET) missing.push('WOOCOMMERCE_CONSUMER_SECRET');

  if (missing.length) {
    throw new Error(
      `Missing WooCommerce credentials in .env: ${missing.join(', ')}`
    );
  }
}

let client;

function getWooClient() {
  if (client) return client;
  assertEnv();
  client = new WooCommerceRestApi({
    url: WOOCOMMERCE_STORE_URL,
    consumerKey: WOOCOMMERCE_CONSUMER_KEY,
    consumerSecret: WOOCOMMERCE_CONSUMER_SECRET,
    version: WOOCOMMERCE_API_VERSION,
  });
  return client;
}

export { getWooClient };

