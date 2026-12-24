// Work only in the built tree. Keep the source masters and social JPEG intact.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export async function prepareReleasePhotos() {
  const replacements = {};
  const root = 'dist/assets/images';
  for (const name of fs.readdirSync(root, {recursive:true})) {
    if (!/\.(png|jpe?g)$/i.test(name) || name.startsWith('social/')) continue;
    const original = path.join(root,name);
    const dest = original.replace(/\.[^.]+$/, '-editorial.webp');
    if (fs.existsSync(dest)) throw Error('Refusing to overwrite ' + dest);
    const source = sharp(original);
    const meta = await source.metadata();
    const output = await source.rotate().webp({quality:88, effort:5}).toFile(dest);
    if (output.width * output.height !== meta.width * meta.height) throw Error('Photo size changed: ' + name);
    replacements[original.slice(4)] = dest.slice(4);
  }
  return replacements;
}
