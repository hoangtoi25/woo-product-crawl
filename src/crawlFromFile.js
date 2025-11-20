#!/usr/bin/env node
/* eslint-disable unicorn/prefer-top-level-await */
import 'dotenv/config';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { crawlWooProduct } from './crawlWooProduct.js';

const [inputPath, outputPathArg] = process.argv.slice(2);

if (!inputPath) {
  console.error(
    'Usage: npm run crawl:file -- <urls.txt> [output.json]\n' +
      ' - <urls.txt>: mỗi dòng là 1 URL sản phẩm\n' +
      ' - [output.json]: file kết quả (mặc định: products.json)'
  );
  process.exit(1);
}

const outputPath = outputPathArg || 'products.json';

try {
  const urls = await readUrlsFile(inputPath);
  if (!urls.length) {
    console.error('No URLs found in file.');
    process.exit(1);
  }

  console.log(`Found ${urls.length} URLs. Crawling...`);
  const results = [];

  for (const url of urls) {
    console.log(`\n=== Crawling ${url} ===`);
    try {
      const product = await crawlWooProduct(url);
      results.push({ success: true, url, product });
    } catch (error) {
      console.error(`Failed to crawl ${url}:`, error.message);
      results.push({ success: false, url, error: error.message });
      process.exitCode = 1;
    }
  }

  const absoluteOut = resolve(process.cwd(), outputPath);
  await writeFile(absoluteOut, JSON.stringify(results, null, 2), 'utf8');
  console.log(`\nSaved crawl results to: ${absoluteOut}`);
} catch (error) {
  console.error('Unexpected error:', error.message);
  process.exitCode = 1;
}

async function readUrlsFile(path) {
  const raw = await readFile(path, 'utf8');
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));
}


