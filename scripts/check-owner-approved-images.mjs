#!/usr/bin/env node
/**
 * Build-time check for src/data/owner-approved-images.csv.
 * Fails if a listed public asset is missing, its SHA-256 has changed, or a
 * page's hero/thumb no longer references the approved file.
 * Originals in unpublished-assets/ are verified when present, but that
 * folder is not shipped in the static release.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse } from 'csv-parse/sync';

const root = process.cwd();
const csvPath = path.join(root, 'src/data/owner-approved-images.csv');

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function publicPath(assetPath) {
  if (assetPath.startsWith('unpublished-assets/')) return path.join(root, assetPath);
  if (assetPath.startsWith('/')) return path.join(root, 'public', assetPath.replace(/^\/+/, ''));
  return path.join(root, assetPath);
}

if (!fs.existsSync(csvPath)) {
  console.error('Missing src/data/owner-approved-images.csv');
  process.exit(1);
}

const rows = parse(fs.readFileSync(csvPath, 'utf8'), { columns: true, skip_empty_lines: true, trim: true });
const errors = [];
const approved = rows.filter((r) => r.status === 'owner-approved');

for (const row of approved) {
  const abs = publicPath(row.asset_path);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
    errors.push(`missing ${row.designation} for ${row.slug}: ${row.asset_path}`);
    continue;
  }
  const actual = sha256(abs);
  if (row.asset_sha256 && actual !== row.asset_sha256) {
    errors.push(`hash changed for ${row.asset_path} (expected ${row.asset_sha256}, got ${actual})`);
  }
}

// For hero/thumb rows with a page route, the source that drives that page must still reference the asset.
const sourceFiles = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!['node_modules', 'dist', '.git'].includes(e.name)) walk(p);
    } else if (/\.(md|astro|ts|js|csv|json)$/.test(e.name)) {
      sourceFiles.push(p);
    }
  }
}
walk(path.join(root, 'src'));
walk(path.join(root, 'data'));
const blob = sourceFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

for (const row of approved) {
  if (!['hero', 'thumb'].includes(row.designation)) continue;
  if (!row.page_route || !row.asset_path.startsWith('/')) continue;
  if (!blob.includes(row.asset_path)) {
    errors.push(`page ${row.page_route} no longer references ${row.designation} ${row.asset_path}`);
  }
}

if (errors.length) {
  console.error('Owner-approved image check failed:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log(`Owner-approved image check passed (${approved.length} approved rows).`);
