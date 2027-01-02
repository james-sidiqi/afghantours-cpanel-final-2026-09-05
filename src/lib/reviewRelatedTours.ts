// Connected journeys in protected 2027 review mode must use the actual review
// itinerary, not legacy tour slugs, prices, durations or route associations.
import points from '../../public/data/maps/afghanToursAttractions.json';
import { reviewMapDays } from './tourReviewMap';
import { reviewCardCopy, reviewImage, reviewPath, tourReviewEnabled, tourReviewListingProducts, weekendReviewLanding, weekendReviewVariants, reviewPackagePrice } from './tourProgram2027';

const hubProvince: Record<string,string> = {KBLC:'KBL', BMYC:'BMY', HERC:'HER', MAZC:'BAL', KDRC:'KDR', JBDC:'NGH', FAIC:'BDK', GHZC:'GHZ'};
const overnightHub: Record<string,string> = {Kabul:'KBLC', Bamyan:'BMYC', Herat:'HERC', 'Mazar-e-Sharif':'MAZC', Kandahar:'KDRC', Jalalabad:'JBDC', Faizabad:'FAIC', Ghazni:'GHZC'};
const attractionProvince = new Map(points.map(p=>[p.code,p.province_code]));
const normalize = (v:unknown) => String(v||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
const upper = (v:unknown) => String(v||'').trim().toUpperCase();
type Query = { provinceCodes?:unknown[]; hubCodes?:unknown[]; attractionCodes?:unknown[]; terms?:unknown[]; all?:boolean };

export function reviewRelatedCards(query:Query) {
 if(!tourReviewEnabled) return [];
 const provinces=new Set((query.provinceCodes||[]).map(upper).filter(Boolean));
 const hubs=new Set((query.hubCodes||[]).map(upper).filter(Boolean));
 const attractions=new Set((query.attractionCodes||[]).map(upper).filter(Boolean));
 const terms=(query.terms||[]).map(normalize).filter(t=>t.length>=5);
 return tourReviewListingProducts.filter(product=>{
  if(query.all) return true;
  const variants=product.code==='WKND'?weekendReviewVariants:[product];
  return variants.some(variant=>{
   const days=reviewMapDays(variant);
   const actualHubs=new Set(variant.days_detail.map(d=>overnightHub[d.overnight_hub||'']).filter(Boolean));
   const actualStops=new Set(days.flatMap(d=>d.ids).filter(id=>attractionProvince.has(id)));
   const actualProvinces=new Set([...actualHubs].map(h=>hubProvince[h]).concat([...actualStops].map(id=>attractionProvince.get(id)!)));
   // The summer weekend explicitly visits Topdara in Parwan; its map pin
   // awaits verification, but the province is an explicit planned visit.
   if(variant.review_id==='weekend-in-kabul-summer') actualProvinces.add('PRW');
   const plans=variant.days_detail.map(d=>' '+normalize(d.title+' '+d.client_plan)+' ');
   return [...provinces].some(p=>actualProvinces.has(p))
     || [...hubs].some(h=>actualHubs.has(h))
     || [...attractions].some(a=>actualStops.has(a))
     || terms.some(t=>plans.some(p=>p.includes(' '+t+' ')));
  });
 }).map(p=>({
   reviewCard:true, slug:p.code==='WKND'?'weekend-in-kabul':p.review_id,
   href:p.code==='WKND'?weekendReviewLanding:reviewPath(p),
   hero_image:reviewImage(p), title:p.title, duration_days:p.days,
   season:p.code==='WKND'?'Year-round':p.preferred_window,
   summary:reviewCardCopy[p.code], optional:p.optional, reviewPrice:reviewPackagePrice(p),
 }));
}
