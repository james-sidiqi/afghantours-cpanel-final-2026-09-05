(() => {
const empty={type:"FeatureCollection",features:[]};
const validCoord=c=>Array.isArray(c)&&c.length===2&&c.every(Number.isFinite);
const el=(tag,value,cls)=>{const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e};
const getJson=async p=>{const res=await fetch(p);if(!res.ok)throw Error(p);return res.json()};
const visitGeometry=(coords,emit)=>validCoord(coords)?emit(coords):Array.isArray(coords)&&coords.forEach(c=>visitGeometry(c,emit));
const contextZoom=8.5;
const pointKinds={hub:"Hub",city:"City",airport:"Airport",attraction:"Attraction",border:"Border crossing"};
function activate(root){
 if(root.dataset.maplibreReady)return;
 root.dataset.maplibreReady="true";
 const {days,points}=JSON.parse(root.querySelector("[data-itinerary-map-data]").textContent);
 const canvas=root.querySelector("[data-itinerary-canvas]");
 const summary=root.querySelector(".td-map-summary"), list=root.querySelector(".td-map-places"),status=root.querySelector(".td-map-status");
 const placeById=new Map(points.map(p=>[p.id,p])),provinceNames=new Map();
 const buttons=[...root.querySelectorAll("[data-map-day]")],reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 let active=0,picked="",map=null,loaded=false,fallback=false,initTimer,markers=[],boundaries=empty,roadTracks=empty,visible=[];
 let contextAsked=false,contextLoaded=false,contextLabels=[],contextMarkers=[],scopeCodes=new Set();
 const attribution=root.querySelector(".td-map-footer").appendChild(el("a","Road data © OpenStreetMap contributors"));
 attribution.href="https://www.openstreetmap.org/copyright";attribution.hidden=true;
 function syncContext(){
  if(!loaded)return;
  const zoomed=map.getZoom()>=contextZoom;
  attribution.hidden=!zoomed||!contextLoaded;
  if(!zoomed){contextMarkers.forEach(m=>m.remove());contextMarkers=[];return;}
  if(!contextAsked){
   contextAsked=true;
   getJson("/data/maps/afghanToursRoadNetwork.geojson").then(data=>{
    map.getSource("td-context-roads").setData(data);contextLoaded=true;syncContext();
   }).catch(()=>{}); // Context is optional; pins, cards and the route remain usable.
   getJson("/data/maps/afghanToursLocations.json").then(data=>{
    contextLabels=data.filter(p=>p.is_active&&p.type==="destination"&&p.name&&validCoord([p.longitude,p.latitude]))
      .sort((a,b)=>Number(b.is_hub)-Number(a.is_hub));
    syncContext();
   }).catch(()=>{});
  }
  contextMarkers.forEach(m=>m.remove());contextMarkers=[];
  const width=canvas.clientWidth,height=canvas.clientHeight,occupied=[];
  for(const p of contextLabels){
   if(scopeCodes.size&&!scopeCodes.has(p.parent_code))continue;
   const coords=[p.longitude,p.latitude],xy=map.project(coords);
   const half=Math.max(22,p.name.length*3.8),y=xy.y+19;
   if(xy.x<half+6||xy.x>width-half-6||y<6||y>height-23)continue;
   const rect=[xy.x-half,y,xy.x+half,y+20];
   if(occupied.some(q=>rect[0]<q[2]&&rect[2]>q[0]&&rect[1]<q[3]&&rect[3]>q[1]))continue;
   const label=el("span",p.name,"td-context-label");label.setAttribute("aria-hidden","true");
   contextMarkers.push(new maplibregl.Marker({element:label,anchor:"top",offset:[0,19]}).setLngLat(coords).addTo(map));
   occupied.push(rect);
  }
 }
 const road=d=>["road","road_or_flight"].includes(d.mode)&&d.from&&d.to&&d.from!==d.to;
 function routeFeatures(ds){
  const seen=new Set(),features=[];
  for(const d of ds){
   if(d.mode==="flight_expected"&&d.from&&d.to&&d.from!==d.to){
    const a=placeById.get(d.from),b=placeById.get(d.to),k="air-"+[d.from,d.to].sort().join("-");
    if(a?.kind==="airport"&&b?.kind==="airport"&&!seen.has(k)){
     seen.add(k);features.push({type:"Feature",properties:{id:k,name:a.name+" to "+b.name,kind:"flight"},geometry:{type:"LineString",coordinates:[a.coords,b.coords]}});
    }
    continue;
   }
   if(!road(d))continue;
   const recorded=(d.schematicOnly?[]:roadTracks.features).filter(f=>{const [,a,b]=String(f.properties?.id||"").split("-");return (a===d.from&&b===d.to)||(a===d.to&&b===d.from)});
   for(const f of recorded){
    if(seen.has(f.properties.id))continue;
    seen.add(f.properties.id);
    features.push({...f,properties:{id:f.properties.id,name:f.properties.name,kind:"reference"}});
   }
   if(!recorded.length){
    const a=placeById.get(d.from),b=placeById.get(d.to),k=[d.from,d.to].sort().join("-");
    if(a&&b&&!seen.has(k)){seen.add(k);features.push({type:"Feature",properties:{id:k,name:a.name+" to "+b.name,kind:"schematic"},geometry:{type:"LineString",coordinates:[a.coords,b.coords]}});}
   }
  }
  return features;
 }
 function say(s){status.hidden=!s; status.textContent=s;}
 function choosePlace(id,focus="card"){
  picked=id;
  list.querySelectorAll(".td-map-entry").forEach(c=>{c.classList.toggle("is-picked",c.dataset.place===id);c.querySelector("button").setAttribute("aria-pressed",String(c.dataset.place===id))});
  markers.forEach(([pid,m])=>{m.getElement().classList.toggle("td-map-pin--active",pid===id);m.getElement().setAttribute("aria-pressed",String(pid===id))});
  if(fallback)canvas.querySelectorAll("[data-td-fallback-pin]").forEach(n=>n.setAttribute("aria-pressed",String(n.getAttribute("data-td-fallback-pin")===id)));
  const point=placeById.get(id);
  if(!point)return;
  if(focus==="pin"){
   const card=[...list.children].find(c=>c.dataset.place===id);
   if(!card)return;
   const panel=list.parentElement;
   // A desktop grid can report incidental horizontal overflow (for example, an
   // active outline) without actually being the horizontal card scroller.
   const horizontal=/^(auto|scroll)$/.test(getComputedStyle(list).overflowX)&&list.scrollWidth>list.clientWidth;
   const scroller=horizontal?list:panel;
   const cardRect=card.getBoundingClientRect(), scrollRect=scroller.getBoundingClientRect();
   const start=horizontal?cardRect.left:cardRect.top, end=horizontal?cardRect.right:cardRect.bottom;
   const viewStart=(horizontal?scrollRect.left+scroller.clientLeft:scrollRect.top+scroller.clientTop)+3;
   const viewEnd=viewStart+(horizontal?scroller.clientWidth:scroller.clientHeight)-6;
   // Move only the card tray, and only as far as needed to expose the selection.
   const delta=start<viewStart?start-viewStart:end>viewEnd?(end-start>viewEnd-viewStart?start-viewStart:end-viewEnd):0;
   if(delta&&scroller.scrollBy)scroller.scrollBy({[horizontal?"left":"top"]:delta,behavior:reduce?"instant":"smooth"});
  }else if(loaded)map.easeTo({center:point.coords,duration:reduce?0:350});
 }
 function showCards(ds,routes){
  const d=active?ds[0]:null;
  summary.replaceChildren(el("h3",d?"Day "+d.day+" — "+d.title:"Full itinerary"));
  summary.append(el("p",d?.summary||"Select a day or a stop to explore the journey."));
  if(d?.overnight)summary.append(el("p","Overnight: "+d.overnight));
  if(routes.some(f=>f.properties.kind==="reference"))summary.append(el("p","Gold dashes: recorded reference road track. Subject to confirmation."));
  if(routes.some(f=>f.properties.kind==="schematic"))summary.append(el("p","Grey dots: schematic connection only, not a mapped driving route."));
  if(ds.some(x=>x.mode==="flight_expected"))summary.append(el("p","Blue dashes: flight connection expected, not a confirmed flight path or schedule."));
  if(d&&d.from&&d.to&&d.from!==d.to&&!routes.length&&d.mode!=="flight_expected")summary.append(el("p","Transfer route not yet mapped."));
  if(ds.some(x=>x.ids.some(id=>!placeById.has(id))))summary.append(el("p","Some itinerary stops do not have verified map coordinates."));
  list.replaceChildren();
  for(const [i,p] of visible.entries()){
   const box=el("article","","td-map-entry");box.dataset.place=p.id;
   const button=el("button");button.type="button"; button.setAttribute("aria-pressed",String(picked===p.id));
   if(p.image){const img=el("img");img.src=p.image;img.alt="";img.loading=i>1?"lazy":"eager";img.decoding="async";button.append(img);}
   button.append(el("h4",(active?String(i+1)+". ":"")+p.name));
   button.addEventListener("click",()=>choosePlace(p.id));
   box.append(button,el("p",pointKinds[p.kind]+(p.summary?" · "+p.summary:"")));
   if(!p.image)box.append(el("p","Photo not yet available"));
   if(p.href){const a=el("a","View "+p.name);a.href=p.href;box.append(a);}
   list.append(box);
  }
  if(!visible.length)list.append(el("p","No verified stops to show for this selection. See the itinerary below."));
 }
 function draw(ds,routes){
  if(!loaded)return;
  const codes=new Set([...visible.map(p=>p.province),...ds.flatMap(d=>d.provinces||[]).map(s=>provinceNames.get(String(s).toLowerCase()))].filter(Boolean));
  scopeCodes=codes;
  map.setFilter("td-context-scope",codes.size?["!",["in",["get","province_code"],["literal",[...codes]]]]:["==",["get","province_code"],"__none__"]);
  map.setPaintProperty("td-provinces","fill-color",codes.size?["case",["in",["get","province_code"],["literal",[...codes]]],"#eee4ce","#8d9484"]:"#eee4ce");
  map.getSource("td-routes").setData({type:"FeatureCollection",features:routes});
  markers.forEach(([,m])=>m.remove());markers=[];
  for(const [i,p] of visible.entries()){
   const button=el("button",p.icon?"":active?String(i+1):p.kind==="airport"?"✈":p.kind==="hub"?"◆":"●","td-map-pin");
   if(p.icon){button.classList.add("td-map-pin--custom");const img=el("img");img.src=p.icon;img.alt="";button.append(img);if(active)button.append(el("span",String(i+1),"td-pin-number"));}
   button.type="button";button.title=p.name;button.setAttribute("aria-label",p.name);button.setAttribute("aria-pressed","false");
   button.addEventListener("click",e=>{e.stopPropagation();choosePlace(p.id,"pin")});
   markers.push([p.id,new maplibregl.Marker({element:button,anchor:"center"}).setLngLat(p.coords).addTo(map)]);
  }
  const positions=visible.map(p=>p.coords);
  routes.forEach(f=>visitGeometry(f.geometry.coordinates,c=>positions.push(c)));
  if(!positions.length&&codes.size)boundaries.features.filter(f=>codes.has(f.properties.province_code)).forEach(f=>visitGeometry(f.geometry.coordinates,c=>positions.push(c)));
  if(positions.length===1)map.jumpTo({center:positions[0],zoom:9});
  else if(positions.length){const bounds=new maplibregl.LngLatBounds(positions[0],positions[0]);positions.forEach(p=>bounds.extend(p));map.fitBounds(bounds,{padding:Math.min(60,Math.floor(canvas.clientWidth*.13)),maxZoom:9,duration:0});}
  else map.fitBounds([[60.5,29.2],[74.9,38.6]],{padding:24,maxZoom:6,duration:0});
  syncContext();
 }
 function drawFallback(ds,routes){
  const S=(tag,attrs={},label='')=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(label)n.textContent=label;return n;};
  const W=Math.max(canvas.clientWidth||900,240),H=Math.max(canvas.clientHeight||520,240);
  const svg=S('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':'Interactive schematic itinerary map showing planning hubs and mapped sites; not navigation directions',class:'td-fallback-svg'});
  const area=visible.length?visible.map(p=>p.coords):[[60.5,29.2],[74.9,38.6]];
  const minX=Math.min(...area.map(p=>p[0])),maxX=Math.max(...area.map(p=>p[0])),minY=Math.min(...area.map(p=>p[1])),maxY=Math.max(...area.map(p=>p[1]));
  const cx=(minX+maxX)/2,cy=(minY+maxY)/2,cos=Math.cos(cy*Math.PI/180),k=Math.min((W-60)/Math.max((maxX-minX)*cos,.20),(H-70)/Math.max(maxY-minY,.20));
  const xy=p=>[W/2+(p[0]-cx)*cos*k,H/2-(p[1]-cy)*k];
  for(const f of boundaries.features||[]){const g=f.geometry,polys=g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];const d=polys.flatMap(poly=>poly.map(ring=>ring.map((p,i)=>`${i?'L':'M'} ${xy(p).join(' ')}`).join(' ')+' Z')).join(' ');if(d)svg.append(S('path',{d,fill:'#eee4ce',stroke:'#3e5d4c','stroke-width':.8,'fill-rule':'evenodd'}));}
  for(const route of routes){
   const pts=route.geometry.coordinates;if(!pts?.length)continue;
   const line=pts.map((p,i)=>`${i?'L':'M'} ${xy(p).join(' ')}`).join(' '),isAir=route.properties.kind==='flight';
   svg.append(S('path',{d:line,stroke:isAir?'#317bba':'#735020','stroke-width':3,'stroke-dasharray':isAir?'10 6':'2 6',fill:'none','stroke-linecap':'round'}));
  }
  const occupied=visible.map(p=>{const [x,y]=xy(p.coords);return [x-11,y-11,x+11,y+11];});
  for(const p of visible){
   const [x,y]=xy(p.coords);const g=S('g',{tabindex:0,role:'button','aria-label':p.name,'aria-pressed':String(picked===p.id),'data-td-fallback-pin':p.id,class:'td-fallback-pin'});
   g.append(S('circle',{cx:x,cy:y,r:7,fill:p.kind==='airport'?'#317bba':'#a67210',stroke:'#fffaf4','stroke-width':2}));g.append(S('title',{},p.name));
   const focus=()=>choosePlace(p.id,'pin');g.addEventListener('click',focus);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focus();}});svg.append(g);
   if(['hub','city','airport'].includes(p.kind)){
    const w=p.name.length*6.2,rect=[x+11,y-10,x+11+w,y+8];
    if(rect[2]<W-5&&rect[1]>4&&rect[3]<H-4&&!occupied.some(r=>rect[0]<r[2]&&rect[2]>r[0]&&rect[1]<r[3]&&rect[3]>r[1])){
     occupied.push(rect);svg.append(S('text',{x:x+11,y:y+4,fill:'#183128',stroke:'#fffaf4','stroke-width':3,'paint-order':'stroke','font-size':11,'font-weight':700,'pointer-events':'none'},p.name));
    }
   }
  }
  canvas.replaceChildren(svg);
 }
 function enableFallback(){
  if(fallback)return;fallback=true;loaded=false;clearTimeout(initTimer);
  try{map?.remove();}catch(_){}map=null;markers=[];
  root.dataset.itineraryMapLoaded='fallback';canvas.classList.add('td-map-fallback');
  say('Simplified interactive map: dotted road connections and blue dashed flight connections are schematic, not navigation directions.');
  chooseDay(active);
  if(!boundaries.features.length)getJson('/data/maps/afghantours-provinces.geojson').then(data=>{boundaries=data;chooseDay(active);}).catch(()=>{});
  if('ResizeObserver' in globalThis)new ResizeObserver(()=>{const ds=active?days.filter(d=>d.day===active):days;drawFallback(ds,routeFeatures(ds.map(d=>({...d,schematicOnly:true}))));}).observe(canvas);
 }
 function chooseDay(n){
  if(n!==0&&!days.some(d=>d.day===n))return;
  active=n;picked="";
  buttons.forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.mapDay)===n)));
  const ds=active?days.filter(d=>d.day===active):days;
  visible=[...new Set(ds.flatMap(d=>d.ids))].map(id=>placeById.get(id)).filter(Boolean);
  const routes=routeFeatures(fallback?ds.map(d=>({...d,schematicOnly:true})):ds);showCards(ds,routes);if(fallback)drawFallback(ds,routes);else draw(ds,routes);
 }
 buttons.forEach(b=>b.addEventListener("click",()=>chooseDay(Number(b.dataset.mapDay))));
 root.querySelector("[data-itinerary-reset]").addEventListener("click",()=>chooseDay(0));
 window.addEventListener("afghantours:map-day",e=>{chooseDay(Number(e.detail?.day));root.scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"})});
 chooseDay(0);
 if(!globalThis.maplibregl){enableFallback();return;}
 initTimer=setTimeout(()=>{if(!loaded)enableFallback()},12000);
 Promise.all([getJson("/data/maps/afghantours-provinces.geojson"),getJson("/data/maps/afghanToursAdditionalTracks.geojson").catch(()=>empty)]).then(([data,tracks])=>{
  boundaries=data;roadTracks=tracks;if(fallback){chooseDay(active);return;}
  for(const f of boundaries.features)for(const key of ["province_code","province_name","province_slug"]){const v=f.properties[key];if(v)provinceNames.set(String(v).toLowerCase(),f.properties.province_code);}
  map=new maplibregl.Map({container:canvas,style:{version:8,sources:{provinces:{type:"geojson",data:boundaries},"td-routes":{type:"geojson",data:empty},"td-context-roads":{type:"geojson",data:empty}},layers:[
   {id:"background",type:"background",paint:{"background-color":"#172b22"}},
   {id:"td-provinces",type:"fill",source:"provinces",paint:{"fill-color":"#eee4ce","fill-opacity":1}},
   {id:"td-context-roads",type:"line",source:"td-context-roads",minzoom:contextZoom,layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#817665","line-opacity":.73,"line-width":["interpolate",["linear"],["zoom"],contextZoom,.75,12,2.2]}},
   {id:"td-context-scope",type:"fill",source:"provinces",minzoom:contextZoom,filter:["==",["get","province_code"],"__none__"],paint:{"fill-color":"#8d9484","fill-opacity":1}},
   {id:"td-borders",type:"line",source:"provinces",paint:{"line-color":"#3e5d4c","line-width":.8}},
   {id:"td-schematic",type:"line",source:"td-routes",filter:["==",["get","kind"],"schematic"],paint:{"line-color":"#4a5153","line-opacity":.9,"line-width":3,"line-dasharray":[.45,1.4]}},
   {id:"td-reference",type:"line",source:"td-routes",filter:["==",["get","kind"],"reference"],paint:{"line-color":"#a67210","line-opacity":.98,"line-width":4,"line-dasharray":[1.2,1.15]}},
   {id:"td-flight",type:"line",source:"td-routes",filter:["==",["get","kind"],"flight"],paint:{"line-color":"#317bba","line-opacity":.95,"line-width":3,"line-dasharray":[3,2]}}
  ]},center:[67.7,34.5],zoom:5,maxZoom:12,minZoom:3,dragRotate:false,scrollZoom:false,pitchWithRotate:false,renderWorldCopies:false,attributionControl:false});
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({showCompass:false}),"top-right");
  map.on("moveend",syncContext);
  map.once("load",()=>{if(fallback)return;try{clearTimeout(initTimer);loaded=true;root.dataset.itineraryMapLoaded="true";say("");chooseDay(active);}catch(_){enableFallback();}});
  map.on("error",()=>{if(!loaded)enableFallback()});map.on("webglcontextlost",enableFallback);
  if("ResizeObserver"in globalThis)new ResizeObserver(()=>map?.resize()).observe(canvas);
 }).catch(enableFallback);
}
document.querySelectorAll("[data-maplibre-itinerary]").forEach(activate);
})();
