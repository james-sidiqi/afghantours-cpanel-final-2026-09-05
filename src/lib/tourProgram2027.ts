// Review mode is explicit and must never be used as a production release.
// The content projection contains no supplier rates, real customer records,
// proposed departure dates or selling prices; private review-only retail
// previews are optional external input, never committed as approved prices.
import fs from "node:fs";
import program from '../../data/2027-tour-review.json';
import editorial from '../../data/2027-review-editorial.json';
import retail from '../../data/2027-package-prices.json';
import { packageOptions, packageStartingLabel, validateReviewPreview, reviewPackageOptionsWithPreview, previewStartingLabel } from './tourPackages.mjs';
export const reviewEditorial = editorial.tours as Record<string,{overview:string;practical:string}>;
export const reviewCardCopy = editorial.cards as Record<string,string>;
export const tourReviewEnabled = process.env.AFGHANTOURS_2027_REVIEW === '1';
export const tourReviewProducts = program.products;
export const reviewPath = (product: typeof tourReviewProducts[number]) => '/tours/2027-review/' + product.review_id + '/';
export const reviewPhotoPath = (file: string) => Object.hasOwn(program.canonical_review_photo_hashes, file)
  ? file : '/assets/images/2027-review/' + file;
export const reviewImage = (product: typeof tourReviewProducts[number]) =>
  product.hero ? reviewPhotoPath(product.hero) : null;

// Keep seasonal variants in the itinerary dataset, not as competing catalog cards.
export const weekendReviewVariants = tourReviewProducts.filter(p => p.code === 'WKND');
export const weekendReviewLanding = '/tours/2027-review/weekend-in-kabul/';
export const weekendReviewDefault = weekendReviewVariants.find(p => p.variant === 'Autumn')!;
export const tourReviewListingProducts = tourReviewProducts.filter(p => p.code !== 'WKND' || p.review_id === weekendReviewDefault.review_id);

// Never fall back to a legacy price. The Weekend catalog card spans all four
// variants; the individual seasonal detail shows only that variant's options.
const previewPath = tourReviewEnabled ? process.env.AFGHANTOURS_2027_PRICE_PREVIEW_FILE : undefined;
const privatePreviewRows = previewPath ? validateReviewPreview(JSON.parse(fs.readFileSync(previewPath,'utf8')), tourReviewProducts) : [];
export const hasReviewPreviewRates = privatePreviewRows.length > 0;
export const reviewPackageOptions = (product: typeof tourReviewProducts[number]) =>
  hasReviewPreviewRates ? reviewPackageOptionsWithPreview(product, retail.offers, privatePreviewRows) : packageOptions(product, retail.offers);
export const reviewPackagePrice = (product: typeof tourReviewProducts[number]) => {
  const variants = product.code === 'WKND' ? weekendReviewVariants : [product];
  return hasReviewPreviewRates ? previewStartingLabel(variants, retail.offers, privatePreviewRows) : packageStartingLabel(variants, retail.offers);
};
