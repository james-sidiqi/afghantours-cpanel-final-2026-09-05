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
 let active=0,picked="",map=null,loaded=false,markers=[],boundaries=empty,roadTracks=empty,visible=[];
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
   if(!road(d))continue;
   const recorded=roadTracks.features.filter(f=>{const [,a,b]=String(f.properties?.id||"").split("-");return (a===d.from&&b===d.to)||(a===d.to&&b===d.from)});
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
   if(delta)scroller.scrollBy({[horizontal?"left":"top"]:delta,behavior:reduce?"instant":"smooth"});
  }else if(loaded)map.easeTo({center:point.coords,duration:reduce?0:350});
 }
 function showCards(ds,routes){
  const d=active?ds[0]:null;
  summary.replaceChildren(el("h3",d?"Day "+d.day+" — "+d.title:"Full itinerary"));
  summary.append(el("p",d?.summary||"Select a day or a stop to explore the journey."));
  if(d?.overnight)summary.append(el("p","Overnight: "+d.overnight));
  if(routes.some(f=>f.properties.kind==="reference"))summary.append(el("p","Gold dashes: recorded reference road track. Subject to confirmation."));
  if(routes.some(f=>f.properties.kind==="schematic"))summary.append(el("p","Grey dots: schematic connection only, not a mapped driving route."));
  if(d?.mode==="flight_expected")summary.append(el("p","Flight expected. No confirmed flight path or schedule shown."));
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
 function chooseDay(n){
  if(n!==0&&!days.some(d=>d.day===n))return;
  active=n;picked="";
  buttons.forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.mapDay)===n)));
  const ds=active?days.filter(d=>d.day===active):days;
  visible=[...new Set(ds.flatMap(d=>d.ids))].map(id=>placeById.get(id)).filter(Boolean);
  const routes=routeFeatures(ds);showCards(ds,routes);draw(ds,routes);
 }
 buttons.forEach(b=>b.addEventListener("click",()=>chooseDay(Number(b.dataset.mapDay))));
 root.querySelector("[data-itinerary-reset]").addEventListener("click",()=>chooseDay(0));
 window.addEventListener("afghantours:map-day",e=>{chooseDay(Number(e.detail?.day));root.scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"})});
 chooseDay(0);
 if(!globalThis.maplibregl){say("The interactive map is unavailable. You can still browse itinerary photo cards.");return;}
 Promise.all([getJson("/data/maps/afghantours-provinces.geojson"),getJson("/data/maps/afghanToursAdditionalTracks.geojson").catch(()=>empty)]).then(([data,tracks])=>{
  boundaries=data;roadTracks=tracks;
  for(const f of boundaries.features)for(const key of ["province_code","province_name","province_slug"]){const v=f.properties[key];if(v)provinceNames.set(String(v).toLowerCase(),f.properties.province_code);}
  map=new maplibregl.Map({container:canvas,style:{version:8,sources:{provinces:{type:"geojson",data:boundaries},"td-routes":{type:"geojson",data:empty},"td-context-roads":{type:"geojson",data:empty}},layers:[
   {id:"background",type:"background",paint:{"background-color":"#172b22"}},
   {id:"td-provinces",type:"fill",source:"provinces",paint:{"fill-color":"#eee4ce","fill-opacity":1}},
   {id:"td-context-roads",type:"line",source:"td-context-roads",minzoom:contextZoom,layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#817665","line-opacity":.73,"line-width":["interpolate",["linear"],["zoom"],contextZoom,.75,12,2.2]}},
   {id:"td-context-scope",type:"fill",source:"provinces",minzoom:contextZoom,filter:["==",["get","province_code"],"__none__"],paint:{"fill-color":"#8d9484","fill-opacity":1}},
   {id:"td-borders",type:"line",source:"provinces",paint:{"line-color":"#3e5d4c","line-width":.8}},
   {id:"td-schematic",type:"line",source:"td-routes",filter:["==",["get","kind"],"schematic"],paint:{"line-color":"#4a5153","line-opacity":.9,"line-width":3,"line-dasharray":[.45,1.4]}},
   {id:"td-reference",type:"line",source:"td-routes",filter:["==",["get","kind"],"reference"],paint:{"line-color":"#a67210","line-opacity":.98,"line-width":4,"line-dasharray":[1.2,1.15]}}
  ]},center:[67.7,34.5],zoom:5,maxZoom:12,minZoom:3,dragRotate:false,scrollZoom:false,pitchWithRotate:false,renderWorldCopies:false,attributionControl:false});
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({showCompass:false}),"top-right");
  map.on("moveend",syncContext);
  map.once("load",()=>{loaded=true;root.dataset.itineraryMapLoaded="true";say("");chooseDay(active);});
  map.on("error",()=>{if(!loaded)say("Map could not be drawn. The itinerary photo cards remain available.")});
  if("ResizeObserver"in globalThis)new ResizeObserver(()=>map.resize()).observe(canvas);
 }).catch(()=>say("Map could not be drawn. The itinerary photo cards remain available."));
}
document.querySelectorAll("[data-maplibre-itinerary]").forEach(activate);
})();
