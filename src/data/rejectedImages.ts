// Photos James has rejected for display. The files stay in the repo (never deleted);
// listing them here stops every shared image resolver and folder gallery from using them.
// Each entry: path -> reason / approval basis.
export const REJECTED_IMAGES: Record<string, string> = {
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
export const isRejectedImage = (src?: string | null): boolean => {
  const clean = String(src || '').split('?')[0];
  return Object.prototype.hasOwnProperty.call(REJECTED_IMAGES, clean)
    || REJECTED_IMAGE_FOLDERS.some((folder) => clean.startsWith(folder));
};
