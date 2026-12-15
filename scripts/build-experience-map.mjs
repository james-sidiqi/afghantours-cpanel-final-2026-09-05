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
const data={points:mappings,inventory:coverage};
fs.writeFileSync('public/maplibre-explorer/experiences.js','window.afghanToursExperiences='+JSON.stringify(data)+';\n');
fs.mkdirSync('docs/at-punch-list',{recursive:true});
fs.writeFileSync('docs/at-punch-list/map-reconciliation.json',JSON.stringify({baselineCatalogPoints:catalog.points.length,baselineDefaultMarkers:3,renderedEligibleMarkers:mappings.length,categories:[...new Set(entries.map(e=>e.category))].map(category=>({category,published:entries.filter(e=>e.category===category).length,mappedSubjects:coverage.filter(e=>e.category===category&&e.locations.length).length,mappedLocations:mappings.filter(e=>e.category===category).length})),inventory:coverage,locations:mappings.map(({id,coords,category,subject,evidence})=>({id,coords,category,subject,evidence}))},null,2)+'\n');
