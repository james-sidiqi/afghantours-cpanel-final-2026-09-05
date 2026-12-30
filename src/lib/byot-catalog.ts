import { accessPolicyFor } from './tourPlanningPolicy';
import { getCollection } from 'astro:content';
import { getAttractionImage, getActivityImage, getCulturalExperienceImage, hasRealImage } from './images';
import { getCulinaryExperiences } from './culinary';
import cultureLinksCsv from '../../data/cultural_experience_hubs.csv?raw';
import { parseCSV, isActive } from './csv';
import locationsCsv from '../../data/locations.csv?raw';
import attractionsCsv from '../../data/attractions_master.csv?raw';
import activitiesCsv from '../../data/activities.csv?raw';
import activityHubsCsv from '../../data/activity_hubs.csv?raw';
export async function byotCatalog(){
const cardPhoto=(src:string)=>{const thumb=src.endsWith('/hero.webp')?src.replace(/hero\.webp$/,'thumb.webp'):src;return hasRealImage(thumb)?thumb:src;};
const locations = parseCSV(locationsCsv).filter(x => isActive(x.is_active));
const provinces = locations.filter(x => x.type === 'province').sort((a,b)=>a.name.localeCompare(b.name));
const provinceCodes = new Set(provinces.map(x=>x.location_code));
const bySlug = new Map(locations.map(x=>[x.slug,x]));
const byCode = new Map(locations.map(x=>[x.location_code,x]));
function provinceFor(slug: string) {
  let row = bySlug.get(slug);
  const seen = new Set<string>();
  while (row && !seen.has(row.location_code)) {
    if (provinceCodes.has(row.location_code)) return row.location_code;
    seen.add(row.location_code);
    row = byCode.get(row.parent_code);
  }
  return '';
}
const links = parseCSV(activityHubsCsv).filter(x=>isActive(x.is_active));
const places = parseCSV(attractionsCsv).filter(x=>isActive(x.is_active) && x.attraction_code && x.name && provinceCodes.has(x.province_code)).sort((a,b)=>a.name.localeCompare(b.name));
const activities = parseCSV(activitiesCsv).filter(x=>isActive(x.is_active) && x.activity_code && x.name).sort((a,b)=>a.name.localeCompare(b.name));

const cultureLinks = parseCSV(cultureLinksCsv).filter(x=>isActive(x.is_active));
const cultural = await getCollection('cultural-experiences');
const nameToProvince = new Map(provinces.map(p=>[p.name.toLowerCase(),p.location_code]));
const cultureRows = cultural.map(e=>({...accessPolicyFor(e.slug),id:'cultural:'+e.slug,label:e.data.card_title||e.data.title,category:'Cultural experience',color:'#303D73',image:cardPhoto(getCulturalExperienceImage({...e.data,slug:e.slug})),provinces:[...new Set([...e.data.provinces.map(n=>nameToProvince.get(n.toLowerCase())||''),...cultureLinks.filter(l=>l.experience_slug===e.slug).map(l=>provinceFor(l.hub_slug))].filter(Boolean))]}));
const culinaryRows = getCulinaryExperiences().map(e=>({id:e.experience_code,label:e.name,category:'Culinary experience',color:'#8C3828',image:cardPhoto(e.image),provinces:[...new Set([provinceFor(e.hub_slug),...e.provinces.map(n=>nameToProvince.get(n.toLowerCase())||'')].filter(Boolean))]})).filter(e=>e.id);
const pickRows = {
 attractions:places.map(p=>({...accessPolicyFor(p.slug),id:p.attraction_code,label:p.name,category:'Attraction',color:'#17382d',image:cardPhoto(getAttractionImage(p)),provinces:[p.province_code]})),
 activities:activities.map(a=>({id:a.activity_code,label:a.name,category:'Activity',color:'#17382d',image:cardPhoto(getActivityImage(a)),provinces:[...new Set(links.filter(l=>l.activity_slug===a.slug).map(l=>provinceFor(l.hub_slug)).filter(Boolean))]})),
 experiences:[...cultureRows,...culinaryRows].sort((a,b)=>a.label.localeCompare(b.label))
};

return {provinces,pickRows};
}
