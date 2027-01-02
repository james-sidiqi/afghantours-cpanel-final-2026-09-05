/** Commercial availability and approved retail pricing are separate gates.
 * Do not derive a retail price from draft cost estimates, old tour pricing, or
 * hotel star ratings. The same itinerary and core inclusions apply to all tiers.
 */
export const PACKAGE_TIERS = Object.freeze([
  { id: 'budget', name: 'Budget', headline: 'Keep it simple', accommodation: 'Practical, more economical accommodation where available', transportation: 'Value-focused, route-appropriate transport' },
  { id: 'standard', name: 'Standard', headline: 'Everyday comfort', accommodation: 'Standard accommodation selected for the route', transportation: 'Standard comfort, route-appropriate transport' },
  { id: 'premium', name: 'Premium', headline: 'More comfort', accommodation: 'Upgraded accommodation where available', transportation: 'Higher-comfort transport where available' },
  { id: 'luxury', name: 'Luxury', headline: 'Our highest comfort option', accommodation: 'Luxury accommodation options in Kabul', transportation: 'Higher-end, route-appropriate transport where available' },
]);

export function packageTiersForTour(product) {
  // Owner instruction, January 2: Luxury is available only on Weekend in Kabul.
  return PACKAGE_TIERS.filter(tier => tier.id !== 'luxury' || product?.code === 'WKND');
}

export function packageOptions(product, records = []) {
  return packageTiersForTour(product).map(tier => {
    const matching = records.filter(row => row.review_id === product?.review_id && row.tier === tier.id);
    // Duplicate or conflicting approvals fail closed.
    const row = matching.length === 1 ? matching[0] : null;
    const available = row?.availability === 'available';
    const price = available && row?.retail_status === 'approved' &&
      Number.isSafeInteger(row.price_usd) && row.price_usd > 0 ? row.price_usd : null;
    return { ...tier, price, status: row?.availability === 'unavailable' ? 'unavailable' : price !== null ? 'approved' : 'pending' };
  });
}

export function lowestApprovedPackagePrice(products, records = []) {
  const prices = products.flatMap(product => packageOptions(product, records))
    .map(option => option.price).filter(price => price !== null);
  return prices.length ? Math.min(...prices) : null;
}

export const formatPackageUSD = amount => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0
}).format(amount);

export function packageStartingLabel(products, records = []) {
  const price = lowestApprovedPackagePrice(products, records);
  return price === null ? null : 'From: ' + formatPackageUSD(price) + ' per person, twin sharing';
}


// Draft retail amounts are deliberately separate from the owner-approved
// catalog and only loaded for an authenticated, explicitly requested review.
export function validateReviewPreview(input, products) {
  if (input?.status !== 'PROPOSED_OWNER_REVIEW_ONLY' || input.currency !== 'USD' || !Array.isArray(input.offers)) throw Error('Invalid private package price preview');
  const keys = new Set();
  for (const row of input.offers) {
    const product = products.find(p => p.review_id === row.review_id);
    if (!product || !packageTiersForTour(product).some(t => t.id === row.tier) ||
       !Number.isSafeInteger(row.price_usd) || row.price_usd <= 0 ||
       Object.keys(row).some(k => !['review_id','tier','price_usd'].includes(k))) throw Error('Invalid preview package row');
    const key = row.review_id + ':' + row.tier;
    if (keys.has(key)) throw Error('Duplicate preview package row');
    keys.add(key);
  }
  return input.offers;
}
export function reviewPackageOptionsWithPreview(product, approvedRows, previewRows) {
  return packageOptions(product, approvedRows).map(option => {
    if (option.status !== 'pending') return option;
    const row = previewRows.find(r => r.review_id === product.review_id && r.tier === option.id);
    return row ? {...option, price:row.price_usd, status:'proposed'} : option;
  });
}
export function previewStartingLabel(products, approvedRows, previewRows) {
  const options=products.flatMap(p=>reviewPackageOptionsWithPreview(p,approvedRows,previewRows)).filter(o=>o.price!==null);
  if (!options.length) return null;
  const lowest=options.reduce((a,b)=>a.price<=b.price?a:b);
  return 'From: '+formatPackageUSD(lowest.price)+' per person, twin sharing'+(lowest.status==='proposed'?' · Proposed rate':'');
}
