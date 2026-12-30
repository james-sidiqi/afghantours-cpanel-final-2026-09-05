// Review mode is explicit and must never be used as a production release.
// The content projection contains no supplier rates, real customer records,
// proposed departure dates or selling prices.
import program from '../../data/2027-tour-review.json';
import editorial from '../../data/2027-review-editorial.json';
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
