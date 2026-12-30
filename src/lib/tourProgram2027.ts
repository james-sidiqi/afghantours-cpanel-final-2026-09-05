// Review mode is explicit and must never be used as a production release.
// The content projection contains no supplier rates, real customer records,
// proposed departure dates or selling prices.
import program from '../../data/2027-tour-review.json';
export const tourReviewEnabled = process.env.AFGHANTOURS_2027_REVIEW === '1';
export const tourReviewProducts = program.products;
export const reviewPath = (product: typeof tourReviewProducts[number]) => '/tours/2027-review/' + product.review_id + '/';
export const reviewPhotoPath = (file: string) => Object.hasOwn(program.canonical_review_photo_hashes, file)
  ? file : '/assets/images/2027-review/' + file;
export const reviewImage = (product: typeof tourReviewProducts[number]) =>
  product.hero ? reviewPhotoPath(product.hero) : null;
