(() => {
const empty={type:"FeatureCollection",features:[]};
const validCoord=c=>Array.isArray(c)&&c.length===2&&c.every(Number.isFinite);
const el=(tag,value,cls)=>{const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e};
const getJson=async p=>{const res=await fetch(p);if(!res.ok)throw Error(p);return res.json()};
const visitGeometry=(coords,emit)=>validCoord(coords)?emit(coords):Array.isArray(coords)&&coords.forEach(c=>visitGeometry(c,emit));
const contextZoom=8.5;
const pointKinds={hub:"Hub",city:"City",airport:"Airport",attraction:"Attraction",border:"Border crossing"};
const airportLinks={KBLA:"kabul-city",MAZA:"mazar-e-sharif",HERA:"herat-city",KDRA:"kandahar-city"};
const borderLinks={TRKB:"torkham",SPBB:"spin-boldak-wesh",ISQB:"islam-qala",TGRB:"torghundi",AQNB:"aqina",HRTB:"hairatan",SKBB:"sher-khan-bandar",ISKB:"ishkashim-crossing"};
const linkFor=p=>p.href||(p.kind==="airport"&&airportLinks[p.id]?"/hubs/"+airportLinks[p.id]+"/":p.kind==="border"&&borderLinks[p.id]?"/border-crossings/"+borderLinks[p.id]+"/":"");
function activate(root){
 if(root.dataset.maplibreReady)return;
 root.dataset.maplibreReady="true";
 const {days,points}=JSON.parse(root.querySelector("[data-itinerary-map-data]").textContent);
 const canvas=root.querySelector("[data-itinerary-canvas]");
 const summary=root.querySelector(".td-map-summary"), list=root.querySelector(".td-map-places"),status=root.querySelector(".td-map-status");
 const placeById=new Map(points.map(p=>[p.id,p])),provinceNames=new Map();
 const buttons=[...root.querySelectorAll("[data-map-day]")],reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 let active=0,picked="",map=null,loaded=false,fallback=false,initTimer,markers=[],boundaries=empty,roadTracks=empty,visible=[];
 let contextAsked=false,contextLoaded=false,contextLabels=[],contextMarkers=[],scopeCodes=new Set(),contextRoads=empty;
 let popupOpen=false,popup=null,popupLeader=null,fallbackProject=null,fallbackZoom=1,fallbackFocus=null,lastDays=[],lastRoutes=[];
 const attribution=root.querySelector(".td-map-footer").appendChild(el("a","Road data © OpenStreetMap contributors"));
 attribution.href="https://www.openstreetmap.org/copyright";attribution.target="_blank";attribution.rel="noopener";attribution.hidden=true;
 function syncContext(){
  if(!loaded||!map)return;
  const zoomed=map.getZoom()>=contextZoom;
  attribution.hidden=!zoomed||!contextLoaded;
  if(!zoomed){contextMarkers.forEach(m=>m.remove());contextMarkers=[];return;}
  if(!contextAsked){
   contextAsked=true;
   getJson("/data/maps/afghanToursRoadNetwork.geojson").then(data=>{
    contextRoads=data;contextLoaded=true;if(loaded&&map){map.getSource("td-context-roads").setData(data);syncContext();}else if(fallback)drawFallback(lastDays,lastRoutes);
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
   const recorded=(d.schematicOnly?[]:roadTracks.features).filter(f=>{const id=String(f.properties?.id||"");return id.startsWith("GV-"+d.from+"-"+d.to+"-")||id.startsWith("GV-"+d.to+"-"+d.from+"-")});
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
 function positionPopup(){
  const p=placeById.get(picked);
  if(!popupOpen||!p){popup?.remove();popupLeader?.remove();popup=null;popupLeader=null;return;}
  let point;
  if(fallback&&fallbackProject)point=fallbackProject(p.coords);
  else if(loaded&&map){const q=map.project(p.coords);point=[q.x,q.y];}
  if(!point)return;
  if(!popup||popup.dataset.place!==p.id){
   popup?.remove();popupLeader?.remove();
   popupLeader=el("span","","td-map-popup-leader");popupLeader.setAttribute("aria-hidden","true");
   popup=el("article","","td-map-popup");popup.dataset.place=p.id;popup.setAttribute("aria-label",p.name+" map card");
   const close=el("button","×","td-map-popup-close");close.type="button";close.setAttribute("aria-label","Close map card");close.addEventListener("click",()=>{popupOpen=false;positionPopup();});
   const href=linkFor(p),body=el(href?"a":"div","","td-map-popup-body");
   if(href){body.href=href;body.target="_blank";body.rel="noopener";}
   if(p.image){const img=el("img");img.src=p.image;img.alt="";img.addEventListener("error",()=>img.remove());body.append(img);}
   const copy=el("div","","td-map-popup-copy");copy.append(el("small",pointKinds[p.kind]||"Place"),el("strong",p.name));
   if(href)copy.append(el("span","View "+p.name+" ↗","td-map-popup-link"));body.append(copy);popup.append(body,close);
  }
  if(!popup.isConnected)canvas.append(popupLeader,popup);
  const [x,y]=point,W=canvas.clientWidth||520,H=canvas.clientHeight||320,off=x<0||x>W||y<0||y>H;
  popup.hidden=off;popupLeader.hidden=off;if(off)return;
  const w=popup.offsetWidth||Math.min(W-16,214),h=popup.offsetHeight||112;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),v));
  let left=x+23,top=y-h/2;
  if(left+w>W-8)left=x-w-23;
  if(left<8){left=clamp(x-w/2,8,W-w-8);top=y-h-20>=8?y-h-20:y+20;}
  left=clamp(left,8,W-w-8);top=clamp(top,8,H-h-8);
  popup.style.left=left+"px";popup.style.top=top+"px";
  const ex=clamp(x,left,left+w),ey=clamp(y,top,top+h);
  popupLeader.style.left=x+"px";popupLeader.style.top=y+"px";popupLeader.style.width=Math.hypot(ex-x,ey-y)+"px";popupLeader.style.transform="rotate("+Math.atan2(ey-y,ex-x)+"rad)";
 }
 function choosePlace(id,focus="card"){
  picked=id;popupOpen=true;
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
  else if(fallback&&fallbackZoom>1){fallbackFocus=point.coords;drawFallback(lastDays,lastRoutes);}
  positionPopup();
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
   if(linkFor(p)){const a=el("a","View "+p.name+" ↗");a.href=linkFor(p);a.target="_blank";a.rel="noopener";box.append(a);}
   list.append(box);
  }
  if(!visible.length)list.append(el("p","No verified stops to show for this selection. See the itinerary below."));
 }
 function draw(ds,routes){
  if(!loaded)return;
  const codes=new Set([...visible.map(p=>p.province),...ds.flatMap(d=>d.provinces||[]).map(s=>provinceNames.get(String(s).toLowerCase()))].filter(Boolean));
  scopeCodes=codes;
  map.setFilter("td-context-scope",codes.size?["!",["in",["get","province_code"],["literal",[...codes]]]]:["==",["get","province_code"],"__none__"]);
  map.setPaintProperty("td-provinces","fill-color",codes.size?["case",["in",["get","province_code"],["literal",[...codes]]],"#f2e9d8","#9faaa5"]:"#f2e9d8");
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
  routes.forEach(f=>visitGeometry(f.geometry.coordinates,c=>area.push(c)));
  const minX=Math.min(...area.map(p=>p[0])),maxX=Math.max(...area.map(p=>p[0])),minY=Math.min(...area.map(p=>p[1])),maxY=Math.max(...area.map(p=>p[1]));
  const [cx,cy]=fallbackFocus||[(minX+maxX)/2,(minY+maxY)/2],cos=Math.cos(cy*Math.PI/180),k=Math.min((W-60)/Math.max((maxX-minX)*cos,.20),(H-70)/Math.max(maxY-minY,.20))*fallbackZoom;
  const xy=p=>[W/2+(p[0]-cx)*cos*k,H/2-(p[1]-cy)*k];
  fallbackProject=xy;
  const codes=new Set([...visible.map(p=>p.province),...ds.flatMap(d=>d.provinces||[]).map(s=>provinceNames.get(String(s).toLowerCase()))].filter(Boolean));
  for(const f of boundaries.features||[]){const g=f.geometry,polys=g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];const d=polys.flatMap(poly=>poly.map(ring=>ring.map((p,i)=>`${i?'L':'M'} ${xy(p).join(' ')}`).join(' ')+' Z')).join(' ');if(d)svg.append(S('path',{d,fill:!codes.size||codes.has(f.properties.province_code)?'#f2e9d8':'#9faaa5',stroke:'#687c6c','stroke-width':.8,'fill-rule':'evenodd'}));}
  // Context roads in the fallback use the same reviewed source as MapLibre.
  const showContext=k>=450;
  if(showContext&&!contextAsked){
   contextAsked=true;getJson("/data/maps/afghanToursRoadNetwork.geojson").then(data=>{contextRoads=data;contextLoaded=true;if(fallback)drawFallback(lastDays,lastRoutes);}).catch(()=>{});
  }
  attribution.hidden=!showContext||!contextLoaded;
  if(showContext&&contextLoaded){
   const pieces=[];
   for(const f of contextRoads.features||[]){const line=f.geometry?.coordinates;if(f.geometry?.type!=="LineString"||!line?.length)continue;
    if(!line.some(p=>{const [x,y]=xy(p);return x>=-25&&x<=W+25&&y>=-25&&y<=H+25;}))continue;
    pieces.push(line.map((p,i)=>`${i?'L':'M'} ${xy(p).map(v=>v.toFixed(1)).join(' ')}`).join(' '));
   }
   if(pieces.length)svg.append(S('path',{d:pieces.join(' '),stroke:'#ad9a7b','stroke-width':1,'stroke-opacity':.65,fill:'none','data-td-context-roads':'true'}));
  }
  for(const route of routes){
   const pts=route.geometry.coordinates;if(!pts?.length)continue;
   const line=pts.map((p,i)=>`${i?'L':'M'} ${xy(p).join(' ')}`).join(' '),isAir=route.properties.kind==='flight',isReference=route.properties.kind==='reference';
   svg.append(S('path',{d:line,stroke:isAir?'#317bba':isReference?'#a67210':'#4a5153','stroke-width':isReference?4:3,'stroke-dasharray':isAir?'10 6':isReference?'5 4':'2 6','data-td-route-kind':route.properties.kind,fill:'none','stroke-linecap':'round'}));
  }
  const occupied=visible.map(p=>{const [x,y]=xy(p.coords);return [x-11,y-11,x+11,y+11];});
  for(const p of visible){
   const [x,y]=xy(p.coords);const g=S('g',{tabindex:0,role:'button','aria-label':p.name,'aria-pressed':String(picked===p.id),'data-td-fallback-pin':p.id,class:'td-fallback-pin'});
   g.append(S('circle',{cx:x,cy:y,r:p.icon?13:8,fill:p.kind==='airport'?'#317bba':'#244b3b',stroke:'#fffaf4','stroke-width':2}));if(p.icon)g.append(S('image',{href:p.icon,x:x-12,y:y-12,width:24,height:24,'pointer-events':'none'}));g.append(S('title',{},p.name));
   const focus=()=>choosePlace(p.id,'pin');g.addEventListener('click',focus);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focus();}});svg.append(g);
   if(['hub','city','airport'].includes(p.kind)){
    const w=p.name.length*6.2,rect=[x+11,y-10,x+11+w,y+8];
    if(rect[2]<W-5&&rect[1]>4&&rect[3]<H-4&&!occupied.some(r=>rect[0]<r[2]&&rect[2]>r[0]&&rect[1]<r[3]&&rect[3]>r[1])){
     occupied.push(rect);svg.append(S('text',{x:x+11,y:y+4,fill:'#183128',stroke:'#fffaf4','stroke-width':3,'paint-order':'stroke','font-size':11,'font-weight':700,'pointer-events':'none'},p.name));
    }
   }
  }
  const tools=el("div","","td-fallback-tools");
  for(const [label,name,factor] of [["+", "Zoom in",1.35],["−","Zoom out",1/1.35],["↺","Reset map zoom",0]]){
   const b=el("button",label);b.type="button";b.setAttribute("aria-label",name);b.onclick=()=>{
    fallbackZoom=factor?Math.min(5,Math.max(1,fallbackZoom*factor)):1;fallbackFocus=fallbackZoom>1?placeById.get(picked)?.coords||[cx,cy]:null;drawFallback(lastDays,lastRoutes);
    tools.remove();
   };tools.append(b);
  }
  canvas.replaceChildren(svg,tools);positionPopup();
 }
 function enableFallback(){
  if(fallback)return;fallback=true;loaded=false;clearTimeout(initTimer);
  try{map?.remove();}catch(_){}map=null;markers=[];
  root.dataset.itineraryMapLoaded='fallback';canvas.classList.add('td-map-fallback');
  say('Simplified interactive map. Gold dashes are reference tracks; grey dots and blue flight connections are schematic, not navigation directions.');
  chooseDay(active);
  if('ResizeObserver' in globalThis)new ResizeObserver(()=>drawFallback(lastDays,lastRoutes)).observe(canvas);
 }
 function chooseDay(n){
  if(n!==0&&!days.some(d=>d.day===n))return;
  active=n;picked="";popupOpen=false;positionPopup();fallbackZoom=1;fallbackFocus=null;
  buttons.forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.mapDay)===n)));
  const ds=active?days.filter(d=>d.day===active):days;
  visible=[...new Set(ds.flatMap(d=>d.ids))].map(id=>placeById.get(id)).filter(Boolean);
  const routes=routeFeatures(ds);lastDays=ds;lastRoutes=routes;showCards(ds,routes);if(fallback)drawFallback(ds,routes);else draw(ds,routes);
 }
 buttons.forEach(b=>b.addEventListener("click",()=>chooseDay(Number(b.dataset.mapDay))));
 root.querySelector("[data-itinerary-reset]").addEventListener("click",()=>chooseDay(0));
 window.addEventListener("afghantours:map-day",e=>{chooseDay(Number(e.detail?.day));root.scrollIntoView({block:"start",behavior:reduce?"auto":"smooth"})});
 chooseDay(0);
 if(!globalThis.maplibregl)enableFallback();
 else initTimer=setTimeout(()=>{if(!loaded)enableFallback()},10000);
 Promise.all([getJson("/data/maps/afghantours-provinces.geojson"),getJson("/data/maps/afghanToursAdditionalTracks.geojson").catch(()=>empty)]).then(([data,tracks])=>{
  boundaries=data;roadTracks=tracks;
  for(const f of boundaries.features)for(const key of ["province_code","province_name","province_slug"]){const v=f.properties[key];if(v)provinceNames.set(String(v).toLowerCase(),f.properties.province_code);}
  if(fallback){chooseDay(active);return;}
  map=new maplibregl.Map({container:canvas,style:{version:8,sources:{provinces:{type:"geojson",data:boundaries,tolerance:0},"td-routes":{type:"geojson",data:empty},"td-context-roads":{type:"geojson",data:empty}},layers:[
   {id:"background",type:"background",paint:{"background-color":"#182923"}},
   {id:"td-provinces",type:"fill",source:"provinces",paint:{"fill-color":"#f2e9d8","fill-opacity":1}},
   {id:"td-context-roads",type:"line",source:"td-context-roads",minzoom:contextZoom,layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":"#817665","line-opacity":.73,"line-width":["interpolate",["linear"],["zoom"],contextZoom,.75,12,2.2]}},
   {id:"td-context-scope",type:"fill",source:"provinces",minzoom:contextZoom,filter:["==",["get","province_code"],"__none__"],paint:{"fill-color":"#9faaa5","fill-opacity":1}},
   {id:"td-borders",type:"line",source:"provinces",paint:{"line-color":"#687c6c","line-width":.8}},
   {id:"td-schematic",type:"line",source:"td-routes",filter:["==",["get","kind"],"schematic"],paint:{"line-color":"#4a5153","line-opacity":.9,"line-width":3,"line-dasharray":[.45,1.4]}},
   {id:"td-reference",type:"line",source:"td-routes",filter:["==",["get","kind"],"reference"],paint:{"line-color":"#a67210","line-opacity":.98,"line-width":4,"line-dasharray":[1.2,1.15]}},
   {id:"td-flight",type:"line",source:"td-routes",filter:["==",["get","kind"],"flight"],paint:{"line-color":"#317bba","line-opacity":.95,"line-width":3,"line-dasharray":[3,2]}}
  ]},center:[67.7,34.5],zoom:5,maxZoom:12,minZoom:3,dragRotate:false,scrollZoom:false,pitchWithRotate:false,renderWorldCopies:false,attributionControl:false});
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({showCompass:false}),"top-right");
  map.on("moveend",syncContext);map.on("move",positionPopup);map.on("resize",positionPopup);
  map.once("load",()=>{if(fallback)return;try{clearTimeout(initTimer);loaded=true;root.dataset.itineraryMapLoaded="true";say("");chooseDay(active);}catch(_){enableFallback();}});
  map.on("error",()=>{if(!loaded)enableFallback()});map.on("webglcontextlost",enableFallback);
  if("ResizeObserver"in globalThis)new ResizeObserver(()=>map?.resize()).observe(canvas);
 }).catch(enableFallback);
}
document.querySelectorAll("[data-maplibre-itinerary]").forEach(activate);
})();
