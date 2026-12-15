// Photos James has rejected for display. The files stay in the repo (never deleted).
// Two categories (brief 2026-11-29 §21):
//   1. GLOBAL rejections — must not appear anywhere: REJECTED_IMAGES + REJECTED_IMAGE_FOLDERS below,
//      plus `global` entries in imageRejections.json.
//   2. PLACEMENT rejections — rejected for one placement only (e.g. "province:balkh"); the same file can
//      stay valid elsewhere: `placement` entries in imageRejections.json, checked with isRejectedFor().
// Both are matched by public path AND by SHA-256 of the file bytes, so a renamed copy cannot slip back in.
// Server-side (build-time) module only: it reads files under public/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import registry from './imageRejections.json';

export const REJECTED_IMAGES: Record<string, string> = {
  "/assets/images/food/dried-fruits/samangan-pistachios/badghis-pistachio-tree.webp": "Owner PR68 follow-up: bare-tree photo removed from public placements; retain source asset, reject byte-identical aliases",
  '/assets/images/food/produce/central-valley-mulberries/hero.webp': 'James t245: Malatya (Turkey) dried-mulberry photo replaced by the approved mulberry basket; file and credit record kept',
  '/assets/images/experiences/activities/birding/hero.webp': 'James t238: rejected (bird on rocks); replaced by jsp-012 peacock (t240)',
  '/assets/images/experiences/activities/shopping/hero.webp': 'James t238: rejected pomegranate seller; must not be reused under any filename',
  '/assets/images/experiences/activities/shopping/thumb.webp': 'James t238: same pomegranate-seller photo',
  '/assets/images/experiences/activities/sightseeing/hero.webp': 'James t238: rejected turquoise shrine; replaced by jsp-015 (t240)',
  '/assets/images/food/dried-fruit/panjshir-walnuts/hero.webp': 'James t239: rejected grey studio walnut photo',
  '/assets/images/food/dried-fruit/panjshir-walnuts/thumb.webp': 'James t239: same grey studio walnut photo',
  '/assets/images/experiences/cultural/istalif-pottery/gallery/04.webp': 'James t264: rejected black-and-white stacked pots (Istalif Pottery gallery); not used elsewhere; file and credit record kept',
  '/assets/images/attractions/istalif-village/thumb.webp': 'James t264: rejected small duplicate of the potter-in-shop photo (Istalif gallery); large hero.webp kept; not used elsewhere',
  '/assets/images/featured-tours/buzkashi-expedition/hero.webp': 'James t267: AI-looking Buzkashi horsemen-with-crowd shot — remove from entire site; file kept on disk',
  '/assets/images/experiences/activities/shopping/gallery/page-01.webp': 'Byte-identical (SHA-256) renamed copy of rejected /assets/images/experiences/activities/shopping/hero.webp; kept excluded after the 2026-11-26 gallery standardization',
  '/assets/images/food/dried-fruits/panjshir-walnuts/hero.webp': 'Byte-identical (SHA-256) renamed copy of rejected /assets/images/food/dried-fruit/panjshir-walnuts/hero.webp; kept excluded after the 2026-11-26 gallery standardization',
  '/assets/images/food/dried-fruits/panjshir-walnuts/thumb.webp': 'Byte-identical (SHA-256) renamed copy of rejected /assets/images/food/dried-fruit/panjshir-walnuts/thumb.webp; kept excluded after the 2026-11-26 gallery standardization',
  '/assets/images/tours/featured/buzkashi-expedition/hero.webp': 'Byte-identical (SHA-256) renamed copy of rejected /assets/images/featured-tours/buzkashi-expedition/hero.webp; kept excluded after the 2026-11-26 gallery standardization',
};
// Owner rejected the watermelon photograph as non-Afghan. Preserve all files,
// but block every crop/gallery alias so folder discovery cannot bring it back.
const REJECTED_IMAGE_FOLDERS = [
  '/assets/images/food/produce/farah-watermelon/',
];

type PlacementRejection = { placement: string; path: string; sha256?: string; reason: string; date?: string };
type GlobalRejection = { path: string; sha256?: string; reason: string; date?: string };

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const hashCache = new Map<string, string | null>();
const clean = (src?: string | null) => String(src || '').split('?')[0].split('#')[0];

/** SHA-256 of a public image (null when the file is missing or remote). Cached per build. */
export function imageSha256(src?: string | null): string | null {
  const p = clean(src);
  if (!p.startsWith('/')) return null;
  if (hashCache.has(p)) return hashCache.get(p)!;
  let value: string | null = null;
  try {
    const file = path.join(PUBLIC_DIR, p.replace(/^\/+/, ''));
    if (fs.existsSync(file) && fs.statSync(file).isFile()) value = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  } catch { value = null; }
  hashCache.set(p, value);
  return value;
}

const listFolder = (folder: string): string[] => {
  try {
    const dir = path.join(PUBLIC_DIR, folder.replace(/^\/+/, ''));
    return fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => folder + e.name);
  } catch { return []; }
};

// Global hash set: every path-listed rejection, every file in a rejected folder, and registry hashes.
const GLOBAL_HASHES = new Set<string>([
  ...Object.keys(REJECTED_IMAGES).map(imageSha256),
  ...REJECTED_IMAGE_FOLDERS.flatMap(listFolder).map(imageSha256),
  ...((registry.global || []) as GlobalRejection[]).flatMap((r) => [r.sha256 || null, imageSha256(r.path)]),
].filter(Boolean) as string[]);
const GLOBAL_PATHS = new Set<string>(((registry.global || []) as GlobalRejection[]).map((r) => r.path));

const PLACEMENT = (registry.placement || []) as PlacementRejection[];

export const isRejectedImage = (src?: string | null): boolean => {
  const p = clean(src);
  if (!p) return false;
  if (Object.prototype.hasOwnProperty.call(REJECTED_IMAGES, p) || GLOBAL_PATHS.has(p)) return true;
  if (REJECTED_IMAGE_FOLDERS.some((folder) => p.startsWith(folder))) return true;
  const h = imageSha256(p);
  return Boolean(h && GLOBAL_HASHES.has(h));
};

/** True when `src` is globally rejected or rejected for this placement (by path or by file hash). */
export const isRejectedFor = (placement: string | null | undefined, src?: string | null): boolean => {
  if (isRejectedImage(src)) return true;
  if (!placement) return false;
  const p = clean(src);
  const h = imageSha256(p);
  return PLACEMENT.some((r) => r.placement === placement && (r.path === p || (h && (r.sha256 === h || imageSha256(r.path) === h))));
};

export const placementRejections = (placement: string): PlacementRejection[] => PLACEMENT.filter((r) => r.placement === placement);
