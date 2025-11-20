#!/usr/bin/env node
/* eslint-disable unicorn/prefer-top-level-await */
import 'dotenv/config';
import { crawlWooProduct } from './crawlWooProduct.js';
import { publishWooProduct } from './publishWooProduct.js';

const cliArgs = process.argv.slice(2);
const { urls, publishRequested, publishStatus } = parseCliArgs(cliArgs);

if (!urls.length) {
  console.error(
    'Usage: npm run crawl -- <product-url> [more-urls...] [--publish] [--status=publish]'
  );
  process.exit(1);
}

const results = [];

for (const url of urls) {
  console.log(`\n=== Processing ${url} ===`);
  try {
    const product = await crawlWooProduct(url);
    console.log('Scraped product data:');
    console.log(JSON.stringify(product, null, 2));

    if (publishRequested) {
      console.log('Publishing to WooCommerce...');
      const published = await publishWooProduct(product, {
        status: publishStatus,
      });
      console.log(
        JSON.stringify(
          {
            id: published.id,
            permalink: published.permalink,
            status: published.status,
            price: published.price,
          },
          null,
          2
        )
      );
      results.push({ url, success: true, productId: published.id });
    } else {
      results.push({ url, success: true });
    }
  } catch (error) {
    console.error('Failed to process product:', error.message);
    results.push({ url, success: false, error: error.message });
    process.exitCode = 1;
  }
}

if (urls.length > 1) {
  console.log('\n=== Batch summary ===');
  console.table(results);
}

function parseCliArgs(args) {
  const urls = [];
  let publishRequested = false;
  let publishStatus;

  for (const arg of args) {
    if (arg === '--publish') {
      publishRequested = true;
    } else if (arg.startsWith('--status=')) {
      publishStatus = arg.slice('--status='.length);
    } else {
      urls.push(arg);
    }
  }

  if (!urls.length && process.env.PRODUCT_URL) {
    urls.push(process.env.PRODUCT_URL);
  }

  return { urls, publishRequested, publishStatus };
}

