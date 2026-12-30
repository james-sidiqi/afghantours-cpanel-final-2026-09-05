'use strict';
const D=window.afghanToursCatalog;
const Q=id=>document.getElementById(id);
const byHub=Q('hub'), query=Q('query'), category=Q('category'), cards=Q('cards'), statusBox=Q('map-status');
const small=matchMedia('(max-width:720px)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const country=[[60.35,29.25],[75.15,38.75]];
const countryViewport=[[57.8,12],[77.7,53]];
const params=new URLSearchParams(location.search), requested=params.get('scope'), mode=params.get('mode')==='experiences'?'experiences':'destinations';
const activitySelect=Q('activity-select'), activityNote=Q('activity-note'), reference=Q('show-reference');
const experienceData=window.afghanToursExperiences||{points:[],inventory:[]};
const activityCatalog=Object.fromEntries(experienceData.inventory.map(e=>[e.slug,e]));
let nationalLabels=[], nationalRing=[], simplified=false, alignedFootprint=null;
const roadsControl=Q('show-roads');
const roadsId='main-roads';
let roadsEnabled=true, roadsLoad=null;
roadsControl.disabled=true;
let terrainTimer,timer;
let activeHub='country', provinceShapes=null, filtered=[], selected=null, popupId=null, popupElement=null, popupLine=null, map, ready=false, markers=new Map(), rows=new Map(), skipUntil=0, scrollTimer;
const pageOrigin=['4333','4334'].includes(location.port)?'http://'+location.hostname+':4332':location.origin;
for(const [label,rows] of [['Travel hubs',Object.entries(D.hubs).map(([id,h])=>[id,h.place.name])],['Regions',Object.entries(D.regions).map(([id,r])=>['region-'+id,r.name])],['Provinces',Object.entries(D.provinces).map(([id,p])=>['province-'+id,p.name]).sort((a,b)=>a[1].localeCompare(b[1]))]]){
 const g=document.createElement('optgroup');g.label=label;for(const [id,n] of rows)g.append(new Option(n,id));byHub.append(g);
}
const type=()=>activeHub==='country'?'country':activeHub.startsWith('province-')?'province':activeHub.startsWith('region-')?'region':'hub';
const key=()=>activeHub.slice(activeHub.indexOf('-')+1);
const allowed=()=>type()==='province'?[key()]:type()==='region'?(D.regions[key()]?.codes??[]):type()==='hub'?[...new Set([D.hubs[activeHub].place.province,...D.hubs[activeHub].places.map(p=>p.province)].filter(Boolean))]:null;
const title=()=>type()==='country'?'Afghanistan':type()==='hub'?D.hubs[activeHub].place.name.replace(/ City$/,''):type()==='province'?D.provinces[key()].name:D.regions[key()].name;
function valid(id){return id==='country'||!!D.hubs[id]||id?.startsWith('province-')&&!!D.provinces[id.slice(9)]||id?.startsWith('region-')&&!!D.regions[id.slice(7)];}
if(valid(requested))activeHub=requested;
else if(requested){const hit=Object.entries(D.hubs).find(([id,h])=>id.toLowerCase()===requested.toLowerCase()||h.place.url?.split('/').filter(Boolean).at(-1)===requested.toLowerCase());if(hit)activeHub=hit[0];}
// A precise place link uses its reviewed province context so the national backdrop does not obscure the local base map.
if(params.get('place')&&activeHub==='country'){const target=[...D.points,...experienceData.points].find(p=>p.id===params.get('place'));if(target?.province&&D.provinces[target.province])activeHub='province-'+target.province;}
const initialScope=activeHub;
const initialReference=mode==='experiences'&&!params.get('activity');reference.checked=initialReference;
const returnPath=params.get('from');
if(returnPath?.startsWith('/')&&new URL(returnPath,location.origin).origin===location.origin){const back=document.createElement('a');back.href=returnPath;back.textContent='← Return to page';back.className='map-return';Q('activity-nav').before(back);}
const eMapped=slug=>experienceData.points.some(p=>p.subject===slug);
// Planning hubs are not exact venues. Reuse the approved activity-to-hub
// relationships and the existing hub coordinates, never infer venue coordinates.
const activityHubs={...(window.afghanToursPlanningActivities||{}),...Object.fromEntries(Object.entries(experienceData.planning||{}).map(([slug,hubs])=>[slug,{hubs}]))};
const culturalIcons={'afghan-carpets':'cultural-carpet','custom-afghan-clothing':'cultural-clothing','istalif-pottery':'cultural-pottery','glassblowers-of-herat':'cultural-glass','gudiparan-bazi':'cultural-kite','kuchi-nomads':'cultural-kuchi'};
const subjectIcon=(slug,category)=>category==='Activities'?'/assets/map-icons/activity-'+slug+'.webp':category==='Culinary Experiences'?'/assets/map-icons/experience-culinary-experiences.webp':culturalIcons[slug]?'/assets/map-icons/experience-'+culturalIcons[slug]+'.webp':'/assets/map-icons/city-hub-gold.svg';
const activityPlanningPoints=Object.entries(activityHubs).flatMap(([slug,entry])=>{
 const activity=activityCatalog[slug];
 if(!activity)return [];
 return [...new Set(entry.hubs||[])].flatMap(hubId=>{
  const hub=D.hubs[hubId]?.place;
  if(!hub||!hub.coords?.every(Number.isFinite))return [];
  return [{...hub,id:'PLAN-'+slug+'-'+hubId,subject:slug,location:hubId,kind:'activity-planning',category:activity.category,
   name:activity.name+' from '+hub.name,description:'Planning base, not a fixed venue. Exact location, access and conditions are confirmed during trip planning.',
   url:activity.url,linkLabel:'View experience',icon:subjectIcon(slug,activity.category),planningHub:hub.name}];
 });
});
const ePlanning=slug=>activityPlanningPoints.some(p=>p.subject===slug);
const groupedPlanningHubs=categoryFilter=>Object.entries(D.hubs).flatMap(([id,{place:hub}])=>{
 const choices=activityPlanningPoints.filter(p=>p.location===id&&(!categoryFilter||p.category===categoryFilter));if(!choices.length)return [];
 const names=choices.map(p=>activityCatalog[p.subject].name);
 return [{...hub,id:'PLAN-HUB-'+id,location:id,kind:'activity-planning',category:categoryFilter||'Experience planning',
  name:hub.name+' — experience planning',description:names.join(', ')+'. Planning base only; exact sites and access are confirmed during trip planning.',
  url:hub.url,linkLabel:'View travel base',planningHub:hub.name,activityLinks:choices.map(p=>({name:activityCatalog[p.subject].name,url:p.url}))}];
});

if(mode==='experiences'){Q('activity-nav').hidden=false;syncExperienceChoices();}
function syncExperienceChoices(){
 if(mode!=='experiences')return;
 const previous=activitySelect.value;
 activitySelect.replaceChildren(new Option('All experiences & activities',''));
 for(const [id,a] of Object.entries(activityCatalog))if(!category.value||a.category===category.value)activitySelect.add(new Option(a.name+(eMapped(id)?'':ePlanning(id)?' — planning hubs':' — location pending'),id));
 if([...activitySelect.options].some(o=>o.value===previous))activitySelect.value=previous;
}
function locationNote(){return 'The exact location has not been verified. Our team can confirm details during trip planning.';}
function refreshExperienceNote(){
 if(mode!=='experiences')return;
 const a=activityCatalog[activitySelect.value];
 activityNote.textContent=a?(ePlanning(activitySelect.value)?'Gold-ring markers show planning bases, not exact activity sites. Confirm routes and access during planning.':eMapped(activitySelect.value)?'Pins show reviewed locations; confirm access during trip planning.':locationNote()):'Explore verified places and experience planning hubs. Gold-ring markers are planning bases, not exact sites.';
}
const isReference=p=>['airport','border'].includes(p.kind);
byHub.value=activeHub;
const regions=Object.values(D.regions), provinces=Object.values(D.provinces).sort((a,b)=>a.name.localeCompare(b.name)), hubs=Object.values(D.hubs).map(h=>h.place);
const current=(search=false)=>{
 const ids=allowed(), showRef=search||reference.checked||params.has('place');
 if(mode==='experiences'){
  const subject=activitySelect.value;
  const available=subject?[...experienceData.points.filter(p=>p.subject===subject),...activityPlanningPoints.filter(p=>p.subject===subject)]:[...experienceData.points,...groupedPlanningHubs(category.value)];
  if(reference.checked||params.has('place'))available.push(...D.points.filter(isReference));
  return available.filter(p=>(!ids||ids.includes(p.province))&&(type()!=='hub'||p.kind!=='activity-planning'||p.location===activeHub));
 }
 if(type()==='country')return showRef?[...regions,...provinces,...hubs,...D.points.filter(p=>search||params.has('place')||isReference(p))]:[...regions,...hubs];
 if(type()==='hub')return [D.hubs[activeHub].place,...D.hubs[activeHub].places.filter(p=>p.id!==activeHub&&(showRef||!isReference(p)))];
 const pts=[...hubs,...D.points].filter(p=>ids.includes(p.province)&&(showRef||!isReference(p)));
 return type()==='region'?[...provinces.filter(p=>ids.includes(p.id.slice(9))),...pts]:pts;
};
function setCategories(){
 category.replaceChildren(new Option('All categories',''));
 [...new Set(mode==='experiences'?experienceData.inventory.map(e=>e.category):current(true).map(p=>p.category))].sort().forEach(s=>category.add(new Option(s,s)));syncExperienceChoices();
}
function node(tag,cls,content){const n=document.createElement(tag);if(cls)n.className=cls;if(content)n.textContent=content;return n;}
function showCards(){
 const phrase=query.value.trim().toLowerCase();
 filtered=current(Boolean(phrase||category.value)).filter(p=>(!category.value||p.category===category.value||isReference(p)&&reference.checked)&&(!phrase||[p.name,p.description,p.category,p.province&&D.provinces[p.province]?.name].some(t=>String(t||'').toLowerCase().includes(phrase))));
 // Promoting an exact search result makes its pin tappable even when
 // nearby places overlap at country zoom (e.g. Kunduz City and city farmlands).
 const requestedPoint=params.get('place');
 if(!selected&&requestedPoint&&filtered.some(p=>p.id===requestedPoint)){selected=requestedPoint;popupId=requestedPoint;}
 const exact=phrase?filtered.findIndex(p=>p.name.toLowerCase()===phrase):-1;
 if(exact>=0){const [match]=filtered.splice(exact,1);filtered.unshift(match);selected=match.id;popupId=match.id;}
 else if(!filtered.some(p=>p.id===selected)){selected=filtered[0]?.id??null;popupId=null;}
 rows.clear();cards.replaceChildren();
 filtered.forEach((p,i)=>{
  const row=node('article','card');row.dataset.id=p.id;
  const select=node('button','card-select');select.type='button';select.addEventListener('click',()=>p.kind==='area'?changeHub(p.id):selectPlace(p.id,true,'focus'));
  const img=p.image?node('img'):node('span','no-photo','Photo needed');if(p.image){img.src=p.image;img.alt=p.imageAlt||'';img.loading=i<2?'eager':'lazy';img.decoding='async';img.addEventListener('error',()=>{img.replaceWith(node('span','no-photo','Photo needed'));});}
  const copy=node('span','card-copy');copy.append(node('strong','',p.name),node('small','',p.kind==='activity-planning'?'Experience planning hub':p.category),node('em','',p.description));
  if(p.kind==='activity-planning'&&p.image)copy.append(node('small','photo-caption','Photo: '+(p.planningHub||p.name)+' planning hub'));
  select.append(img,copy);row.append(select);
  if(p.activityLinks?.length){const list=node('div','planning-activity-links');for(const a of p.activityLinks){const link=node('a','',a.name);link.href=pageOrigin+a.url;link.target='_blank';link.rel='noopener';list.append(link);}row.append(list);}
  if(p.kind==='area'||p.kind==='hub'){
  const drill=node('button','place-link outline-link','Explore on map →');drill.type='button';drill.addEventListener('click',()=>changeHub(p.id));row.append(drill);
  if(p.url){const detail=node('a','place-link area-guide','Read guide ↗');detail.href=pageOrigin+p.url;detail.target='_blank';detail.rel='noopener';row.append(detail);}
 }else if(p.kind==='office'){
  const details=node('a','place-link outline-link','Office details ↗');details.href=pageOrigin+p.url;details.target='_blank';details.rel='noopener';row.append(details);
  const directions=node('button','place-link area-guide','View on AfghanTours Map');directions.type='button';directions.addEventListener('click',()=>selectPlace(p.id,true,'focus'));row.append(directions);
 }else if(p.url){
  const detail=node('a','place-link',(p.linkLabel||'View place')+' ↗');detail.href=pageOrigin+p.url;detail.target='_blank';detail.rel='noopener';row.append(detail);
 }
  rows.set(p.id,row);cards.append(row);
 });
 Q('empty').hidden=filtered.length>0;
 if(mode==='experiences'){
  const a=activityCatalog[activitySelect.value], pending=a&&!eMapped(activitySelect.value)&&!ePlanning(activitySelect.value);
  const empty=Q('empty');if(pending)empty.hidden=false;empty.querySelector('strong').textContent=pending?'Location confirmation needed':'No places match';
  empty.querySelector('p').textContent=pending?locationNote():category.value==='Culinary Experiences'?'Exact culinary venue locations are awaiting verification. Explore the culinary catalog or choose another category.':'Try another search or clear the filters. Only reviewed locations receive pins.';
  empty.querySelector('.pending-experience-link')?.remove();
  if(pending&&a.url){const link=node('a','pending-experience-link','Read about '+a.name+' ↗');link.href=pageOrigin+a.url;link.target='_blank';link.rel='noopener';empty.querySelector('p').after(link);}
  refreshExperienceNote();
 }
 Q('scope').textContent={country:'Country',hub:'Travel hub area',province:'Province',region:'Region'}[type()];
 Q('heading').textContent=(type()==='country'?'Explore ':'Discover ')+title();
 cards.scrollTop=0;cards.scrollLeft=0;refreshMarkers();paint();layoutNationalLabels();if(fallbackActive)renderFallback();
}
function paint(){
 for(const [id,row] of rows){
  row.classList.toggle('active',id===selected);row.firstElementChild.setAttribute('aria-pressed',String(id===selected));
 }
 for(const [id,m] of markers){
  m.getElement().setAttribute('aria-pressed',String(id===selected));
 }
 const i=filtered.findIndex(p=>p.id===selected);
 Q('prev').disabled=i<1;Q('next').disabled=i<0||i>=filtered.length-1;
 if(!fallbackActive&&ready)positionMapCard();
}
// One shared photo card and new-tab link, anchored to the selected point in
// both renderers. Opening a guide must never navigate away from the map.
function positionMapCard(fallbackPoint){
 const root=Q('map'), p=filtered.find(q=>q.id===popupId);
 if(!p||p.kind==='area'||!p.coords?.every(Number.isFinite)){
  popupElement?.remove();popupLine?.remove();popupElement=null;popupLine=null;return;
 }
 let point=fallbackPoint;
 if(!point&&!fallbackActive&&ready&&map){const projected=map.project(p.coords);point=[projected.x,projected.y];}
 if(!point)return;
 const [x,y]=point,W=root.clientWidth||1000,H=root.clientHeight||680;
 if(!popupElement||popupElement.dataset.placeId!==p.id){
  popupElement?.remove();popupLine?.remove();
  popupLine=node('span','map-card-leader');popupLine.setAttribute('aria-hidden','true');
  popupElement=node('article','map-place-card');popupElement.dataset.placeId=p.id;
  popupElement.setAttribute('aria-label',p.name+' map card');
  const close=node('button','map-place-close','×');close.type='button';close.setAttribute('aria-label','Close map card');close.addEventListener('click',()=>{popupId=null;positionMapCard();});
  const body=node(p.url?'a':'div','map-place-body');
  if(p.url){body.href=pageOrigin+p.url;body.target='_blank';body.rel='noopener';}
  if(p.image){const image=node('img','map-place-photo');image.src=p.image;image.alt=p.imageAlt||'';image.addEventListener('error',()=>image.remove());body.append(image);}
  const copy=node('div','map-place-copy');copy.append(node('small','',p.kind==='activity-planning'?'Planning base · location not guaranteed':p.category),node('strong','',p.name),node('p','',p.description));
  if(p.url)copy.append(node('span','map-place-detail',(p.linkLabel||'View place')+' ↗'));
  body.append(copy);popupElement.append(body,close);
  if(p.activityLinks?.length){const list=node('div','map-place-links');for(const activity of p.activityLinks){const a=node('a','',activity.name+' ↗');a.href=pageOrigin+activity.url;a.target='_blank';a.rel='noopener';list.append(a);}popupElement.append(list);}
 }
 if(!popupElement.isConnected)root.append(popupLine,popupElement);
 const offscreen=x<0||x>W||y<0||y>H;popupElement.hidden=offscreen;popupLine.hidden=offscreen;if(offscreen)return;
 const bounds=root.getBoundingClientRect(), compact=document.body.classList.contains('home-compact');
 let top=8,bottom=H-8;
 if(small.matches&&!compact){
  const picker=document.querySelector('.picker')?.getBoundingClientRect(), discovery=document.querySelector('.discovery')?.getBoundingClientRect();
  if(picker?.height)top=Math.max(top,picker.bottom-bounds.top+6);
  if(discovery?.height)bottom=Math.min(bottom,discovery.top-bounds.top-6);
 }
 // On compact phones, a tall list is still scrollable below the card.
 // Prefer overlapping its upper edge to hiding controls behind the picker.
 if(bottom-top<110)bottom=Math.max(bottom,H-72);
 if(bottom-top<96)top=Math.max(8,bottom-96);
 popupElement.style.maxHeight=Math.max(96,bottom-top)+'px';
 const cw=popupElement.offsetWidth||Math.min(244,W-16),ch=popupElement.offsetHeight||136;
 const clamp=(a,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),a));
 // Try right or left first; keep the actual pin visible with a leader if
 // the preview must shift to avoid an edge or the mobile controls.
 let left=x+22;
 if(left+cw>W-8)left=x-cw-22;
 if(left<8)left=clamp(x-cw/2,8,W-cw-8);
 let above=x+22+cw>W-8&&x-cw-22<8;
 let py=above?(y-ch-20>=top?y-ch-20:y+20):y-ch/2;
 let t=clamp(py,top,bottom-ch);left=clamp(left,8,W-cw-8);
 popupElement.style.left=left+'px';popupElement.style.top=t+'px';
 const ex=clamp(x,left,left+cw),ey=clamp(y,t,t+ch),length=Math.hypot(ex-x,ey-y);
 popupLine.style.left=x+'px';popupLine.style.top=y+'px';popupLine.style.width=length+'px';popupLine.style.transform='rotate('+Math.atan2(ey-y,ex-x)+'rad)';
}
function scrollCard(id){
 const target=rows.get(id);if(!target)return;
 if(small.matches){
  skipUntil=performance.now()+600;
  const x=target.offsetLeft-cards.offsetLeft-(cards.clientWidth-target.offsetWidth)/2;
  cards.scrollTo({left:Math.max(0,x),behavior:reduced.matches?'instant':'smooth'});
 }else{
  const y=target.getBoundingClientRect().top-cards.getBoundingClientRect().top;
  if(y<0||y+target.offsetHeight>cards.clientHeight)cards.scrollTo({top:cards.scrollTop+y,behavior:reduced.matches?'instant':'smooth'});
 }
}
function selectPlace(id,scroll,focus){
 const p=filtered.find(q=>q.id===id);if(!p)return;
 const changed=selected!==id;selected=id;popupId=p.kind==='area'?null:id;paint();if(scroll)scrollCard(id);if(fallbackActive){fallbackSelect(p,focus);return;}
 if(ready&&focus&&p.kind!=='area'&&(changed||scroll)){
  const max=activeHub==='country'?6.2:11.8;
  if(activeHub==='country'){
   map.easeTo({center:p.coords,zoom:Math.min(Math.max(map.getZoom(),5.5),max),duration:reduced.matches?0:420});
  }else{
   map.easeTo({center:p.coords,zoom:Math.min(Math.max(map.getZoom(),9.2),max),padding:small.matches?{top:110,bottom:175,left:0,right:0}:0,duration:reduced.matches?0:420});
  }
 }
}
function changeHub(id){
 if(!valid(id))return;
 byHub.value=id;activeHub=id;query.value='';selected=null;popupId=null;setCategories();showCards();frame();
}
function refreshMarkers(){
 for(const m of markers.values())m.remove(); markers.clear();
 if(!ready)return;
 for(const p of filtered){
  if(p.kind==='area'||!p.icon)continue;
  const el=node('button',p.kind==='activity-planning'?'pin planning-pin':'pin');el.type='button';el.title=p.name;el.setAttribute('aria-label',p.name);
  const im=node('img');im.src=p.icon;im.alt='';el.append(im);
  // Local labels remain readable if the external style or its glyphs failed.
  if(simplified&&type()!=='country'&&(p.kind==='hub'||p.kind==='city')){
   const label=node('span','scoped-fallback-label',p.name);
   label.setAttribute('aria-hidden','true');el.append(label);
  }
  el.addEventListener('click',e=>{e.stopPropagation();selectPlace(p.id,true,'focus');});
  const m=new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat(p.coords).addTo(map);el.setAttribute('aria-label',p.name);markers.set(p.id,m);
 }
}
// Derive the exterior and shared seams from the exact same polygons used for
// province selection. Never trace a separately simplified national boundary.
function nationalGeometry(shapes){
 const edges=new Map();
 const pos=k=>k.split(',').map(Number);
 for(const f of shapes.features)for(const ring of f.geometry.coordinates)for(let i=1;i<ring.length;i++){
  const [a,b]=[ring[i-1].join(','),ring[i].join(',')].sort();
  if(a===b)continue;
  const k=a+'|'+b, edge=edges.get(k);
  if(edge)edge.count++;else edges.set(k,{a,b,count:1});
 }
 const buildLines=segments=>{
  const neighbors=new Map(), remaining=new Set();
  const id=(a,b)=>a<b?a+'|'+b:b+'|'+a;
  for(const {a,b} of segments){
   if(!neighbors.has(a))neighbors.set(a,[]);if(!neighbors.has(b))neighbors.set(b,[]);
   neighbors.get(a).push(b);neighbors.get(b).push(a);remaining.add(id(a,b));
  }
  const paths=[];
  function trace(start,next){
   const line=[start];let node=start;
   while(remaining.delete(id(node,next))){
    line.push(next);node=next;
    if(neighbors.get(node).length!==2)break;
    next=neighbors.get(node).find(n=>remaining.has(id(node,n)));if(next===undefined)break;
   }
   paths.push(line.map(pos));
  }
  for(const [a,list] of neighbors)if(list.length!==2)for(const b of list)if(remaining.has(id(a,b)))trace(a,b);
  for(const {a,b} of segments)if(remaining.has(id(a,b)))trace(a,b);
  return paths;
 };
 const values=[...edges.values()];
 const exterior=buildLines(values.filter(e=>e.count===1));
 const area=ring=>ring.reduce((sum,p,i)=>i?sum+ring[i-1][0]*p[1]-p[0]*ring[i-1][1]:sum,0);
 exterior.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));
 const [ring,...internal]=exterior;
 if(!ring||String(ring[0])!==String(ring.at(-1)))throw new Error('National boundary does not form a closed ring');
 // Some interior seams use different vertex spacing on either side.
 // Keep the surveyed seam, but never punch slivers through the solid fill.
 if(area(ring)<0)ring.reverse();
 return {outline:{type:'Polygon',coordinates:[ring]},seams:{type:'MultiLineString',coordinates:[...buildLines(values.filter(e=>e.count===2)),...internal]}};
}
// Use the same country footprint for every render mode and every scope.
function alignedGeometry(){
 if(!alignedFootprint&&provinceShapes?.features?.length)alignedFootprint=nationalGeometry(provinceShapes);
 return alignedFootprint;
}
function countryBoundary(){return alignedGeometry()?.outline||D.boundary;}
function boundaryMask(geometry){
 const outside=[[-179.99,-84.9],[179.99,-84.9],[179.99,84.9],[-179.99,84.9],[-179.99,-84.9]];
 const ring=geometry.coordinates[0].slice();
 const area=ring.reduce((s,p,i)=>i?s+ring[i-1][0]*p[1]-p[0]*ring[i-1][1]:s,0);
 if(area>0)ring.reverse();
 return {type:'Polygon',coordinates:[outside,ring]};
}
function nationalMode(){
 const on=type()==='country';
 if(simplified&&ready)statusBox.hidden=on;
 for(const name of ['national-backdrop','national-land','national-seams','national-border']){
  if(map.getLayer(name))map.setLayoutProperty(name,'visibility',on?'visible':'none');
 }
 for(const name of ['afghan-outside','afghan-border','province-outline','region-outline']){
  if(map.getLayer(name))map.setLayoutProperty(name,'visibility',on?'none':'visible');
 }
 syncMainRoads();
 layoutNationalLabels();
}
function layoutNationalLabels(){
 if(!ready||!nationalLabels.length)return;
 const on=type()==='country';
 const container=map.getContainer();
 const rejects=[...markers.entries()].map(([id,m])=>{
  const p=map.project(m.getLngLat()), selectedPin=id===selected;
  return [p.x-(selectedPin?24:19),p.y-(selectedPin?52:43),p.x+(selectedPin?24:19),p.y+3];
 });
 const inside=(x,y,ring)=>{
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const a=ring[i],b=ring[j];
   if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;
  }
  return hit;
 };
 const nationwide=on&&small.matches?nationalRing.map(p=>map.project(p)):null;
 for(const {el,coords,ring} of nationalLabels){
  el.hidden=!on;if(!on)continue;
  const polygon=ring.map(p=>map.project(p));
  const xs=polygon.map(p=>p.x), ys=polygon.map(p=>p.y);
  const w=el.offsetWidth/2+3,h=el.offsetHeight/2+2;
  const loX=Math.min(...xs)+(nationwide?0:w), hiX=Math.max(...xs)-(nationwide?0:w), loY=Math.min(...ys)+(nationwide?0:h), hiY=Math.max(...ys)-(nationwide?0:h);
  if(loX>hiX||loY>hiY){el.hidden=true;continue;}
  const anchor=map.project(coords);
  const base=[Math.min(hiX,Math.max(loX,anchor.x)),Math.min(hiY,Math.max(loY,anchor.y))];
  const offsets=[[0,0],[0,11],[0,-11],[-12,0],[12,0],[-12,11],[12,11],[-12,-11],[12,-11],[0,22],[0,-22],[-25,0],[25,0],[-27,15],[27,15],[-27,-15],[27,-15]];
  const box=offsets.map(([dx,dy])=>[base[0]+dx-w,base[1]+dy-h,base[0]+dx+w,base[1]+dy+h]).find(([l,t,r,b])=>
   l>=8&&r<=container.clientWidth-8&&t>=(small.matches?125:8)&&b<=container.clientHeight-(small.matches?180:8)&&
   !rejects.some(z=>l<z[2]&&r>z[0]&&t<z[3]&&b>z[1])&&
   (!nationwide||inside((l+r)/2,(t+b)/2,polygon))&&
   [[l,t],[l,b],[r,t],[r,b]].every(([x,y])=>inside(x,y,nationwide||polygon))
  );
  if(!box){el.hidden=true;continue;}
  el.style.transform='translate('+Math.round(box[0]+3)+'px,'+Math.round(box[1]+2)+'px)';
  rejects.push(box);
 }
}
function frame(){
 if(fallbackActive){fallbackFrame();return;}
 if(!ready)return;
 map.stop();map.setMinZoom(3.2);map.setPadding({top:0,bottom:0,left:0,right:0});map.setMaxBounds(countryViewport);
 const codes=allowed();
 if(map.getLayer('outside-scope')){
   map.setFilter('outside-scope',codes?['!', ['in', ['get','province_code'],['literal',codes]]]:['==',['get','province_code'],'__none__']);
 }
 if(map.getLayer('province-outline'))map.setPaintProperty('province-outline','line-opacity',.50);
 if(map.getLayer('outside-scope'))map.setPaintProperty('outside-scope','fill-opacity',.92);
 nationalMode();
 if(activeHub==='country'){
  map.dragPan.disable();map.fitBounds(country,{padding:small.matches?{top:142,bottom:205,left:14,right:14}:40,duration:0,maxZoom:6.3});map.setMinZoom(map.getZoom());return;
 }
 map.dragPan.enable();
 let points=type()==='hub'?current().map(p=>p.coords).concat([D.hubs[activeHub].place.coords]):[];
 if(codes&&provinceShapes){
  for(const f of provinceShapes.features)if(codes.includes(f.properties.province_code)){
   const visit=a=>Array.isArray(a)&&typeof a[0]==='number'?points.push(a):a?.forEach?.(visit);
   visit(f.geometry.coordinates);
  }
 }
 if(!points.length)points=current().map(p=>p.coords);
 if(!points.length&&type()==='province'&&D.provinces[key()].coords.every(Number.isFinite))points=[D.provinces[key()].coords];
 if(!points.length){map.fitBounds(country,{padding:40,duration:0});return;}
 let lo=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1]))],hi=[Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
 const pad=(a,b,d)=>Math.max((b-a)*d,.18);
 const a=pad(lo[0],hi[0],.48), c=pad(lo[1],hi[1],.55);
 map.fitBounds([lo,hi],{padding:small.matches?{top:150,bottom:200,left:30,right:40}:85,maxZoom:10.5,duration:0});
 map.setMaxBounds([[Math.max(country[0][0],lo[0]-a),Math.max(country[0][1],lo[1]-c)],[Math.min(country[1][0],hi[0]+a),Math.min(country[1][1],hi[1]+c)]]);
}
const step=delta=>{const i=filtered.findIndex(p=>p.id===selected)+delta;if(filtered[i])selectPlace(filtered[i].id,true,'focus');};
byHub.addEventListener('change',()=>changeHub(byHub.value));
const filters=Q('toggle-filters'), extras=Q('filter-box');
filters.addEventListener('click',()=>{
 let expanded=filters.getAttribute('aria-expanded')==='true';
 filters.setAttribute('aria-expanded',String(!expanded));extras.classList.toggle('filters-open',!expanded);extras.parentElement.parentElement.classList.toggle('is-filter-open',!expanded);
});
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin||e.data?.kind!=='afghantours:focus-province')return;
 const match=provinces.find(p=>p.slug===e.data.slug);if(match)changeHub(match.id);
});
query.addEventListener('input',showCards);category.addEventListener('change',()=>{syncExperienceChoices();selected=null;popupId=null;showCards();});
reference.addEventListener('change',showCards);
activitySelect.addEventListener('change',()=>{
 query.value='';selected=null;popupId=null;showCards();
 const matches=filtered.filter(p=>!isReference(p));if(matches.length===1)selectPlace(matches[0].id,false,'focus');
});
Q('clear-explorer-filters').addEventListener('click',()=>{popupId=null;query.value='';category.value='';activitySelect.value='';syncExperienceChoices();showCards();query.focus({preventScroll:true});});
Q('prev').onclick=()=>step(-1);Q('next').onclick=()=>step(1);
Q('zoom-in').onclick=()=>fallbackActive?fallbackZoomBy(1.35):ready&&map.zoomIn();Q('zoom-out').onclick=()=>fallbackActive?fallbackZoomBy(1/1.35):ready&&map.zoomOut();Q('reset').onclick=()=>{activitySelect.value='';activityNote.textContent='Pins show experiences with mapped locations.';reference.checked=initialReference;roadsEnabled=true;roadsControl.checked=true;changeHub(initialScope);if(fallbackActive)loadFallbackLayer('roads',true);};
cards.addEventListener('scroll',()=>{
 if(!small.matches||performance.now()<skipUntil)return;
 clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{
  if(performance.now()<skipUntil)return;
  const center=cards.getBoundingClientRect().left+cards.clientWidth/2;
  let nearest=null, best=Infinity;
  for(const [id,r] of rows){const b=r.getBoundingClientRect(), dist=Math.abs((b.left+b.right)/2-center);if(dist<best){best=dist;nearest=id;}}
  if(nearest)selectPlace(nearest,false,'focus');
 },120);
},{passive:true});
// The site-owned road network stays available when external tiles are slow or
// blocked. It belongs below the country and province masks, not above them.
function syncMainRoads(){
 if(fallbackActive){roadsControl.disabled=false;roadsControl.checked=roadsEnabled;loadFallbackLayer('roads',roadsEnabled);return;}
 const scoped=ready;
 const on=scoped&&roadsEnabled;
 roadsControl.disabled=!scoped;
 roadsControl.checked=on;
 const visibility=()=>roadsEnabled?'visible':'none';
 if(!ready)return;
 if(map.getLayer(roadsId)){map.setLayoutProperty(roadsId,'visibility',visibility());map.moveLayer(roadsId,type()==='country'&&map.getLayer('national-seams')?'national-seams':'afghan-outside');return;}
 if(!on||roadsLoad)return;
 roadsLoad=fetch('/data/maps/afghanToursRoadNetwork.geojson')
  .then(r=>{if(!r.ok)throw Error('roads unavailable');return r.json();})
  .then(data=>{
   if(fallbackActive||!map||!ready)return;
   if(!map.getSource(roadsId))map.addSource(roadsId,{type:'geojson',data});
   if(!map.getLayer(roadsId))map.addLayer({id:roadsId,type:'line',source:roadsId,
    layout:{visibility:visibility(),'line-cap':'round','line-join':'round'},
    paint:{'line-color':['match',['get','class'],'trunk','#a87033','primary','#9b7947','#68705c'],
     'line-width':['interpolate',['linear'],['zoom'],4,.52,7,1,10,1.85,12,2.35],
     'line-opacity':simplified?.78:.54}},type()==='country'&&map.getLayer('national-seams')?'national-seams':'afghan-outside');
  })
  .catch(()=>{
   if(fallbackActive||!roadsEnabled)return;
   roadsControl.checked=false;
   if(simplified){statusBox.hidden=false;statusBox.textContent='Simplified base map. Main roads are unavailable; you can still browse the places.';}
  })
  .finally(()=>{roadsLoad=null;});
}
roadsControl.addEventListener('change',()=>{roadsEnabled=roadsControl.checked;syncMainRoads();});
const layers=[{check:'show-tracks',id:'reference-tracks',url:'/data/maps/afghanToursAdditionalTracks.geojson',paint:{'line-color':'#946829','line-width':['interpolate',['linear'],['zoom'],4,1,10,3.1],'line-opacity':.86,'line-dasharray':[2,2]}}];
for(const def of layers)Q(def.check).addEventListener('change',async e=>{
 if(fallbackActive){Q('track-note').hidden=!e.target.checked;loadFallbackLayer('tracks',e.target.checked);return;}
 if(!ready){e.target.checked=false;return;}
 const on=e.target.checked;
 if(def.id==='reference-tracks')Q('track-note').hidden=!on;
 if(map.getLayer(def.id)){map.setLayoutProperty(def.id,'visibility',on?'visible':'none');return;}
 if(!on)return;
 try{
  const res=await fetch(def.url);if(!res.ok)throw Error('map layer');
  const layer=await res.json();
  if(fallbackActive||!map||!ready)return;
  if(!map.getSource(def.id))map.addSource(def.id,{type:'geojson',data:layer});
  if(!map.getLayer(def.id))map.addLayer({id:def.id,type:'line',source:def.id,layout:{visibility:Q(def.check).checked?'visible':'none'},paint:def.paint});
 }catch(_){if(fallbackActive)return;Q(def.check).checked=false;Q('track-note').hidden=true;statusBox.hidden=false;statusBox.textContent='This map layer is unavailable. You can still browse the places.';}
});
function controls(enabled){['zoom-in','zoom-out','reset'].forEach(id=>Q(id).disabled=!enabled);}

let fallbackActive=false, fallbackZoom=1, fallbackFocus=null, fallbackShapesRequested=false;
const fallbackLayers={};
function loadFallbackLayer(name,on){
 if(!on||fallbackLayers[name]){renderFallback();return;}
 fallbackLayers[name]={loading:true};
 const path=name==='roads'?'afghanToursRoadNetwork.geojson':'afghanToursAdditionalTracks.geojson';
 fetch('/data/maps/'+path).then(r=>{if(!r.ok)throw Error(path);return r.json();}).then(data=>{fallbackLayers[name]={data};renderFallback();}).catch(()=>{delete fallbackLayers[name];const control=Q(name==='roads'?'show-roads':'show-tracks');control.checked=false;if(name==='roads')roadsEnabled=false;statusBox.textContent='Simplified map. A reference layer could not be loaded.';renderFallback();});
}
const svgNS='http://www.w3.org/2000/svg';
function fallbackSvg(tag,attrs={},content){
 const el=document.createElementNS(svgNS,tag);
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));
 if(content)el.textContent=content;
 return el;
}
function fallbackClickable(el,label,fn){
 el.setAttribute('role','button');el.setAttribute('tabindex','0');el.setAttribute('aria-label',label);
 el.style.cursor='pointer';el.addEventListener('click',fn);
 el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}});
}
function renderFallback(){
 if(!fallbackActive)return;
 const root=Q('map'), codes=allowed(), features=provinceShapes?.features||[];
 const validCoord=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite);
 const pointList=[];
 const collect=a=>{if(validCoord(a))pointList.push(a);else if(Array.isArray(a))a.forEach(collect);};
 if(type()!=='country'){
  for(const f of features)if(codes?.includes(f.properties.province_code))collect(f.geometry.coordinates);
  for(const p of current())collect(p.coords);
 }
 let lo=country[0],hi=country[1];
 if(pointList.length){
  lo=[Math.min(...pointList.map(p=>p[0])),Math.min(...pointList.map(p=>p[1]))];
  hi=[Math.max(...pointList.map(p=>p[0])),Math.max(...pointList.map(p=>p[1]))];
 }
 const mobile=small.matches, compact=document.body.classList.contains('home-compact');
 const W=Math.max(240,root.clientWidth||1000), H=Math.max(210,(root.clientHeight||680)-(mobile&&!compact?250:0));
 const inset={left:12,right:12,top:mobile?8:Math.min(50,H*.12),bottom:12};
 const width=W-inset.left-inset.right,height=H-inset.top-inset.bottom;
 const center=fallbackFocus||[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2];
 const lonScale=Math.cos(center[1]*Math.PI/180);
 const ratio=Math.min(width/Math.max((hi[0]-lo[0])*lonScale,.20),height/Math.max(hi[1]-lo[1],.20))*fallbackZoom;
 const project=p=>[inset.left+width/2+(p[0]-center[0])*lonScale*ratio,inset.top+height/2-(p[1]-center[1])*ratio];
 const pins=filtered.filter(p=>p.kind!=='area'&&validCoord(p.coords));
 const labelCandidates=[];
 const occupied=pins.map(p=>{const [x,y]=project(p.coords);return [x-15,y-15,x+15,y+15];});
 const pathFor=geometry=>{
  if(!geometry)return '';
  const polys=geometry.type==='Polygon'?[geometry.coordinates]:geometry.type==='MultiPolygon'?geometry.coordinates:[];
  return polys.flatMap(poly=>poly.map(ring=>ring.filter(validCoord).map((p,i)=>(i?'L':'M')+project(p).map(v=>v.toFixed(2)).join(' ')).join(' ')+' Z')).join(' ');
 };
 const svg=fallbackSvg('svg',{viewBox:'0 0 '+W+' '+H,role:'group','aria-label':'Simplified interactive Afghanistan map',class:'at-svg-map'});
 const boundary=pathFor(countryBoundary());
 if(boundary){
  const defs=fallbackSvg('defs'),clip=fallbackSvg('clipPath',{id:'fallback-country-clip'});
  clip.append(fallbackSvg('path',{d:boundary,'clip-rule':'evenodd'}));defs.append(clip);svg.append(defs);
  // A single solid silhouette underneath the provinces avoids tiny rendering
  // seams; in scoped views use the unselected colour so no bright fringe leaks.
  svg.append(fallbackSvg('path',{'data-country-footprint':'true',d:boundary,fill:codes?'#9faaa5':'#f2e9d8','fill-rule':'evenodd'}));
 }
 const provinceGroup=fallbackSvg('g',{'data-province-layer':'true','clip-path':'url(#fallback-country-clip)'});
 svg.append(provinceGroup);
 for(const f of features){
  const code=f.properties.province_code, p=D.provinces[code], visible=!codes||codes.includes(code);
  const d=pathFor(f.geometry);if(!d)continue;
  const path=fallbackSvg('path',{d,fill:visible?'#f2e9d8':'#9faaa5',stroke:'#687c6c','stroke-width':1.15,'fill-rule':'evenodd','vector-effect':'non-scaling-stroke'});
  if(visible&&p&&(type()==='country'||type()==='region'))fallbackClickable(path,'Explore '+p.name,()=>changeHub('province-'+code));
  provinceGroup.append(path);
  if(p)path.append(fallbackSvg('title',{},p.name));
  if(visible&&p&&validCoord(p.coords)&&!mobile)labelCandidates.push(p);
 }
 // The same local GeoJSON road network and reference tracks work without WebGL.
 if(boundary){
  const draw=(name,enabled)=>{
   if(!enabled||!fallbackLayers[name]?.data)return;
   const group=fallbackSvg('g',{'data-map-layer':name,'clip-path':'url(#fallback-country-clip)','pointer-events':'none'});
   const paths={};
   for(const f of fallbackLayers[name].data.features||[]){
    const cls=name==='tracks'?'track':String(f.properties?.class||'secondary').replace('_link','');
    if(name==='roads'&&type()==='country'&&fallbackZoom<2&&cls==='secondary')continue;
    const lines=f.geometry?.type==='LineString'?[f.geometry.coordinates]:f.geometry?.type==='MultiLineString'?f.geometry.coordinates:[];
    for(const line of lines){
     const d=line.filter(validCoord).map((p,i)=>(i?'L':'M')+project(p).map(v=>v.toFixed(1)).join(' ')).join(' ');
     if(d)(paths[cls]??=[]).push(d);
    }
   }
   for(const [cls,pieces] of Object.entries(paths))group.append(fallbackSvg('path',{d:pieces.join(' '),fill:'none',stroke:cls==='trunk'?'#a87033':cls==='primary'?'#a58b65':cls==='track'?'#946829':'#8d9786','stroke-width':cls==='trunk'?1.4:cls==='track'?1.7:.8,'stroke-opacity':cls==='track'?.9:.72,'stroke-linejoin':'round','stroke-dasharray':cls==='track'?'3 2':'none'}));
   svg.append(group);
  };
  draw('roads',roadsControl.checked);draw('tracks',Q('show-tracks').checked);
  svg.append(fallbackSvg('path',{'data-country-border':'true',d:boundary,fill:'none',stroke:'#879789','stroke-width':1.15,'pointer-events':'none','vector-effect':'non-scaling-stroke'}));
 }
 // Suppress labels that would overlap a pin or another visible label.
 for(const p of labelCandidates){
  const [x,y]=project(p.coords),font=11,half=p.name.length*font*.29+3;
  const box=[x-half,y-11,x+half,y+3];
  if(box[0]<4||box[2]>W-4||box[1]<inset.top||box[3]>H-4||occupied.some(b=>box[0]<b[2]&&box[2]>b[0]&&box[1]<b[3]&&box[3]>b[1]))continue;
  occupied.push(box);
  svg.append(fallbackSvg('text',{x,y,'text-anchor':'middle','font-size':font,'font-weight':600,fill:'#294238','pointer-events':'none',stroke:'#f2e9d8','stroke-width':2,'paint-order':'stroke'},p.name));
 }
 // Draw the selected pin last so overlapping pins stay selectable.
 pins.sort((a,b)=>Number(a.id===selected)-Number(b.id===selected));
 for(const p of pins){
  const [x,y]=project(p.coords);if(x<0||x>W||y<0||y>H)continue;
  const g=fallbackSvg('g',{transform:'translate('+x+' '+y+')','data-fallback-id':p.id,'aria-pressed':String(p.id===selected)});
  g.append(fallbackSvg('title',{},p.name));
  g.append(fallbackSvg('circle',{r:p.id===selected?14:11,fill:p.kind==='activity-planning'?'#f2e9d8':p.id===selected?'#d6a548':'#244b3b',stroke:p.kind==='activity-planning'?'#d6a548':'#fff','stroke-width':p.kind==='activity-planning'?3:2}));
  if(p.icon)g.append(fallbackSvg('image',{href:p.icon,x:-10,y:-10,width:20,height:20,'pointer-events':'none'}));
  fallbackClickable(g,p.name,()=>selectPlace(p.id,true,'focus'));
  svg.append(g);
 }
 root.replaceChildren(svg);
 const selectedPlace=filtered.find(p=>p.id===popupId);
 if(selectedPlace?.coords?.every(Number.isFinite)){
  const [px,py]=project(selectedPlace.coords), bounds=svg.getBoundingClientRect(), container=root.getBoundingClientRect();
  const scale=bounds.width&&bounds.height?Math.min(bounds.width/W,bounds.height/H):1;
  positionMapCard([bounds.width?bounds.left-container.left+(bounds.width-W*scale)/2+px*scale:px,bounds.height?bounds.top-container.top+(bounds.height-H*scale)/2+py*scale:py]);
 }
}
function fallbackFrame(){fallbackZoom=1;fallbackFocus=null;renderFallback();}
function fallbackSelect(p,focus){
 if(focus&&p.kind!=='area'&&Array.isArray(p.coords)&&(type()!=='country'||fallbackZoom>1)){fallbackFocus=p.coords;if(type()!=='country')fallbackZoom=Math.max(1.6,fallbackZoom);}
 renderFallback();
}
function fallbackZoomBy(delta){
 fallbackZoom=Math.max(1,Math.min(5,fallbackZoom*delta));
 if(fallbackZoom===1)fallbackFocus=null;
 else if(!fallbackFocus){const p=filtered.find(p=>p.id===selected);if(p?.coords?.every(Number.isFinite))fallbackFocus=p.coords;}
 renderFallback();
}
function appFallback(){
 if(fallbackActive)return;
 fallbackActive=true;ready=false;
 clearTimeout(terrainTimer);clearTimeout(timer);
 try{map?.remove();}catch(_){}
 map=null;markers.clear();nationalLabels=[];
 Q('map').classList.add('is-svg-fallback');
 statusBox.hidden=false;statusBox.textContent='Simplified interactive map. Local roads, reference tracks and places are available.';
 roadsControl.disabled=false;roadsControl.checked=roadsEnabled;Q('show-tracks').disabled=false;
 controls(true);renderFallback();loadFallbackLayer('roads',roadsEnabled);loadFallbackLayer('tracks',Q('show-tracks').checked);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>renderFallback()).observe(Q('map'));
 if(!provinceShapes&&!fallbackShapesRequested){
  fallbackShapesRequested=true;
  fetch('./shapes/afghantours-provinces.geojson').then(r=>{if(!r.ok)throw Error('province shapes');return r.json();}).then(p=>{provinceShapes=p;renderFallback();}).catch(()=>{});
 }
}

controls(false);setCategories();
const initialSubject=params.get('activity');
if(mode==='experiences'&&initialSubject&&activityCatalog[initialSubject]){category.value=activityCatalog[initialSubject].category;syncExperienceChoices();activitySelect.value=initialSubject;}
showCards();
try{
 map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:D.hubs.BMYC.place.coords,zoom:6.5,minZoom:3.2,maxZoom:12.5,maxBounds:countryViewport,pitch:0,maxPitch:0,bearing:0,dragRotate:false,touchPitch:false,scrollZoom:false,attributionControl:false,keyboard:false,renderWorldCopies:false,cooperativeGestures:true});
 map.touchZoomRotate.disableRotation();
 // A tile-service outage must not hide the site-owned boundaries, pins, or photo cards.
 map.on('webglcontextlost',appFallback);map.on('resize',()=>positionMapCard());
 terrainTimer=setTimeout(()=>{
  if(ready||fallbackActive)return;
  simplified=true;
  try{map.setStyle({version:8,sources:{},layers:[{id:'local-terrain',type:'background',paint:{'background-color':'#efe9dc'}}]},{diff:false});}catch(_){appFallback();}
 },4800);
 timer=setTimeout(()=>{if(!ready)appFallback()},12000);
 fetch('./shapes/afghantours-provinces.geojson').then(r=>{if(!r.ok)throw new Error('province shapes');return r.json();}).then(p=>{
  provinceShapes=p;if(fallbackActive){renderFallback();return;}if(ready){try{addBoundaries();frame();}catch(_){appFallback();}}
 }).catch(()=>{statusBox.hidden=false;statusBox.textContent='Province outlines are unavailable. Photos and location pins still work.';});
 function addBoundaries(){
  if(!provinceShapes||map.getSource('provinces'))return;
  const {outline,seams}=alignedGeometry();nationalRing=outline.coordinates[0];
  const feature=geometry=>({type:'Feature',properties:{},geometry});
  map.getSource('afghan-mask').setData(feature(boundaryMask(outline)));
  map.getSource('afghan-outline').setData(feature(outline));
  map.addSource('provinces',{type:'geojson',data:provinceShapes,tolerance:0});
  map.addLayer({id:'outside-scope',type:'fill',source:'provinces',filter:['==',['get','province_code'],'__none__'],paint:{'fill-color':'#9faaa5','fill-opacity':.72}});
  map.addLayer({id:'province-outline',type:'line',source:'provinces',paint:{'line-color':'#748578','line-width':1,'line-opacity':.58}});
  map.addLayer({id:'province-click-area',type:'fill',source:'provinces',paint:{'fill-color':'#1c3b2e','fill-opacity':0}});
  // Selected regions are the union of their province fills. An independently
  // simplified regional outline can offset the province seams, so draw only
  // the actual province boundaries and the canonical national border.
  map.addSource('national-footprint',{type:'geojson',data:feature(outline),tolerance:0});
  map.addSource('national-province-seams',{type:'geojson',data:feature(seams),tolerance:0});
  map.addLayer({id:'national-land',type:'fill',source:'national-footprint',paint:{'fill-color':'#f2e9d8','fill-opacity':1}});
  map.addLayer({id:'national-seams',type:'line',source:'national-province-seams',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#687c6c','line-width':['interpolate',['linear'],['zoom'],3.2,.8,8,1.55],'line-opacity':1}});
  map.addLayer({id:'national-border',type:'line',source:'national-footprint',layout:{'line-join':'round'},paint:{'line-color':'#a0ad97','line-width':1.45,'line-opacity':1}});
  const labels=node('div','national-labels');labels.setAttribute('aria-hidden','true');map.getCanvas().after(labels);
  nationalLabels=provinceShapes.features.slice().sort((a,b)=>{
   const size=f=>Math.abs(f.geometry.coordinates[0].reduce((sum,p,i,ring)=>i?sum+ring[i-1][0]*p[1]-p[0]*ring[i-1][1]:sum,0));
   return size(b)-size(a);
  }).flatMap(f=>{
   const p=D.provinces[f.properties.province_code];
   if(!p?.coords?.every(Number.isFinite))return [];
   const el=node('span','national-label',p.name);el.hidden=true;labels.append(el);return [{el,coords:p.coords,ring:f.geometry.coordinates[0]}];
  });
  map.on('move',()=>{layoutNationalLabels();positionMapCard();});
  map.on('click','province-click-area' ,e=>{if(['country','region'].includes(type())&&e.features?.[0]&&(!allowed()||allowed().includes(e.features[0].properties.province_code)))changeHub('province-'+e.features[0].properties.province_code);});
  map.on('mousemove','province-click-area',()=>{map.getCanvas().style.cursor=['country','region'].includes(type())?'pointer':'';});
  map.on('mouseleave','province-click-area',()=>{map.getCanvas().style.cursor='';});
 }
 map.once('load',()=>{
  if(fallbackActive)return;
  try{
  clearTimeout(timer);clearTimeout(terrainTimer);
  map.addSource('afghan-mask',{type:'geojson',data:{type:'Feature',properties:{},geometry:boundaryMask(countryBoundary())},tolerance:0});
  map.addLayer({id:'afghan-outside',type:'fill',source:'afghan-mask',paint:{'fill-color':'#182923','fill-opacity':1}});
  map.addSource('afghan-outline',{type:'geojson',data:{type:'Feature',properties:{},geometry:countryBoundary()},tolerance:0});
  map.addLayer({id:'afghan-border',type:'line',source:'afghan-outline',paint:{'line-color':'#879789','line-width':1.15}});
  // The opaque backdrop sits above *all* basemap layers, so basemap labels,
  // roads, and mismatched border geometry cannot leak through at any zoom.
  map.addLayer({id:'national-backdrop',type:'background',layout:{visibility:type()==='country'?'visible':'none'},paint:{'background-color':'#182923','background-opacity':1}});
  ready=true;statusBox.hidden=!simplified;if(simplified)statusBox.textContent='Simplified base map. Main roads and AfghanTours places are shown where available.';controls(true);addBoundaries();refreshMarkers();paint();frame();if(params.get('place')){const target=filtered.find(p=>p.id===params.get('place'));selectPlace(params.get('place'),true,false);if(target&&target.kind!=='area')map.jumpTo({center:target.coords,zoom:Math.min(15,Math.max(6,Number(params.get('zoom'))||12))});}
  }catch(e){appFallback();}
 });
}catch(e){appFallback();}



