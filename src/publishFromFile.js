#!/usr/bin/env node
/* eslint-disable unicorn/prefer-top-level-await */
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { publishWooProduct } from './publishWooProduct.js';

const [inputPath, statusArg] = process.argv.slice(2);

if (!inputPath) {
  console.error(
    'Usage: npm run publish:file -- <products.json> [status]\n' +
      ' - <products.json>: file JSON do crawl:file tạo ra\n' +
      ' - [status]: trạng thái WooCommerce (vd: draft, publish). Nếu bỏ trống sẽ dùng mặc định trong .env'
  );
  process.exit(1);
}

const publishStatus = statusArg;

try {
  const raw = await readFile(inputPath, 'utf8');
  const items = JSON.parse(raw);

  if (!Array.isArray(items)) {
    throw new Error('Input JSON must be an array.');
  }

  const results = [];

  for (const item of items) {
    const { url, success, product, error } = item;
    if (!success || !product) {
      console.warn(`Skip ${url} because crawl failed: ${error}`);
      results.push({ url, success: false, reason: 'crawl_failed' });
      continue;
    }

    console.log(`\n=== Publishing ${url} ===`);
    try {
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
      results.push({
        url,
        success: true,
        productId: published.id,
        link: published.permalink,
      });
    } catch (publishError) {
      console.error(`Failed to publish ${url}:`, publishError.message);
      results.push({
        url,
        success: false,
        reason: 'publish_failed',
        error: publishError.message,
      });
      process.exitCode = 1;
    }
  }

  console.log('\n=== Publish summary ===');
  console.table(results);
} catch (error) {
  console.error('Unexpected error:', error.message);
  process.exitCode = 1;
}


