// Explicit public location coverage. Hub relationships never establish venues.
import fs from 'node:fs';
import vm from 'node:vm';
import { parse } from 'csv-parse/sync';
const context={window:{}};
vm.runInNewContext(fs.readFileSync('public/maplibre-explorer/catalog.js','utf8'),context);
const catalog=context.window.afghanToursCatalog;
const csv=file=>parse(fs.readFileSync(file,'utf8'),{columns:true,skip_empty_lines:true});
const active=r=>r.is_active==='1';
const cultural=fs.readdirSync('src/content/cultural-experiences').filter(f=>f.endsWith('.md')).map(file=>{
 const text=fs.readFileSync('src/content/cultural-experiences/'+file,'utf8');
 return {slug:file.slice(0,-3),name:(text.match(/^(?:card_title|title):\s*"([^"]+)"/m)||[])[1]||file.slice(0,-3)};
});
const entries=[
 ...csv('data/activities.csv').filter(active).map(r=>({slug:r.slug,name:r.name,category:'Activities',url:'/activities/'+r.slug+'/'})),
 ...cultural.map(r=>({...r,category:'Cultural Experiences',url:'/cultural-experiences/'+r.slug+'/'})),
 ...csv('data/culinary_experiences.csv').filter(active).map(r=>({slug:r.slug,name:r.name,category:'Culinary Experiences',url:'/cultural-experiences/culinary/'+r.slug+'/'}))
];
const mappings=[
 ...catalog.points.filter(p=>p.kind==='experience'&&p.url==='/cultural-experiences/buzkashi/').map(p=>({...p,category:'Cultural Experiences',subject:'buzkashi',evidence:'data/geo/public-experience-points.json'})),
 // Existing public area, already used by the skiing filter. It is an area,
 // never a resort, trailhead or meeting point.
 {...catalog.points.find(p=>p.id==='BMY-005'),id:'ACT-SKI-KOH',name:'Skiing — Koh-e-Baba area',kind:'activity-site',category:'Activities',subject:'skiing',icon:'/assets/map-icons/activity-skiing.webp',url:'/activities/skiing/',description:'Mapped mountain area, not a resort or meeting point. Snow, route, guide and access are confirmed during planning.',evidence:'Existing skiing filter and public attraction BMY-005'}
];
for(const p of mappings){
 if(!p.coords||!p.coords.every(Number.isFinite)||!entries.some(e=>e.slug===p.subject))throw Error('Invalid public experience mapping: '+p.id);
}
const coverage=entries.map(e=>({...e,locations:mappings.filter(p=>p.subject===e.slug&&p.category===e.category).map(p=>p.id),reason:mappings.some(p=>p.subject===e.slug&&p.category===e.category)?null:e.category==='Culinary Experiences'?'Exact public venue coordinates are not verified in data/venue_details.csv.':'No reviewed public site coordinates; hub relationships are planning context only.'}));
// Link published experiences to existing travel hubs, without implying a venue.
const hubIds=Object.fromEntries(Object.entries(catalog.hubs).map(([id,h])=>[h.place.url.split('/').filter(Boolean).at(-1),id]));
const planning={};
const addHub=(slug,hubSlug)=>{
 const id=hubIds[hubSlug];
 if(!id||!entries.some(e=>e.slug===slug)||mappings.some(p=>p.subject===slug))return;
 planning[slug]=[...new Set([...(planning[slug]||[]),id])];
};
for(const r of csv('data/culinary_experiences.csv').filter(active))addHub(r.slug,r.hub_slug);
for(const r of csv('data/cultural_experience_hubs.csv').filter(r=>active(r)&&r.review_status==='LOCKED'))addHub(r.experience_slug,r.hub_slug);
// Owner-approved regional pairings on Dec 26: Herat glassblowers and Kabul kite flying.
// Workshop/flight site access remains by arrangement, never inferred from a hub.
addHub('glassblowers-of-herat','herat-city');
addHub('gudiparan-bazi','kabul-city');
const data={points:mappings,inventory:coverage,planning};
fs.writeFileSync('public/maplibre-explorer/experiences.js','window.afghanToursExperiences='+JSON.stringify(data)+';\n');
fs.mkdirSync('docs/at-punch-list',{recursive:true});
fs.writeFileSync('docs/at-punch-list/map-reconciliation.json',JSON.stringify({baselineCatalogPoints:catalog.points.length,baselineDefaultMarkers:3,renderedEligibleMarkers:mappings.length,categories:[...new Set(entries.map(e=>e.category))].map(category=>({category,published:entries.filter(e=>e.category===category).length,mappedSubjects:coverage.filter(e=>e.category===category&&e.locations.length).length,mappedLocations:mappings.filter(e=>e.category===category).length})),inventory:coverage,locations:mappings.map(({id,coords,category,subject,evidence})=>({id,coords,category,subject,evidence}))},null,2)+'\n');
