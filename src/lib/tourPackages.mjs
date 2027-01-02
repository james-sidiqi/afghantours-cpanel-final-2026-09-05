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
