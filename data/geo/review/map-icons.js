const glyphs={
mountain:'<path d="M2 20 10 5l5 9 3-5 6 11H2zM7 11l3 3 3-3"/>',
valley:'<path d="m2 5 8 13 4-7 8-6M2 21h20"/>',
mosque:'<path d="M6 20v-8q0-5 6-8 6 3 6 8v8M2 20V5l2-3 2 3v7m12 0V5l2-3 2 3v15M10 20v-5q2-3 4 0v5M1 21h22"/>',
shrine:'<path d="M5 21V10l7-7 7 7v11M9 21v-6q3-4 6 0v6M3 21h18"/>',
fort:'<path d="M3 21V5h4v4h4V5h4v4h4V5h3v16H3zm7 0v-6h5v6"/>',
ruins:'<path d="M3 4h8v3H3zm2 3v13m4-13v13M2 21h10m4-10h6v3h-6zm2 3v7m3-7v7"/>',
palace:'<path d="m2 8 10-6 10 6H2zm3 3v9m7-9v9m7-9v9M2 22h20"/>',
minaret:'<path d="M9 21 10 6h4l1 15M8 9h8M9 5l3-4 3 4M6 22h12"/>',
arch:'<path d="M3 22V4h18v18M7 22V12a5 5 0 0 1 10 0v10"/>',
market:'<path d="M3 10 5 3h14l2 7M3 10q3 5 6 0 3 5 6 0 3 5 6 0M5 13v8h14v-8M9 21v-6h6v6"/>',
museum:'<path d="m2 8 10-5 10 5H2zm3 3v8m7-8v8m7-8v8M2 22h20"/>',
garden:'<path d="M12 22V10m0 4C2 14 2 3 12 8c10-5 10 6 0 6M4 22h16"/>',
viewpoint:'<path d="M2 12q10-12 20 0Q12 24 2 12z"/><circle cx="12" cy="12" r="3"/>',
lake:'<path d="M2 9q3-4 6 0t6 0 6 0M2 15q3-4 6 0t6 0 6 0M2 21q3-4 6 0t6 0 6 0"/>',
river:'<path d="M9 2C1 8 21 9 13 15s-4 7-4 7M15 2C7 8 27 9 19 15s-4 7-4 7"/>',
village:'<path d="m2 11 6-6 6 6M4 10v11h8V10m2 4 4-4 4 4m-6 0v7h6v-7"/>',
park:'<path d="m12 2-8 12h4l-5 5h18l-5-5h4L12 2zm0 17v4"/>',
pass:'<path d="m2 17 6-12 4 7 4-7 6 12M9 22l3-7 3 7"/>',
heritage:'<path d="M3 4q5-2 9 2 4-4 9-2v15q-5-2-9 2-4-4-9-2zM12 6v15"/>',
zoo:'<circle cx="5" cy="7" r="2"/><circle cx="10" cy="4" r="2"/><circle cx="15" cy="4" r="2"/><circle cx="20" cy="7" r="2"/><path d="M5 18q7-14 14 0 0 6-7 2-7 4-7-2z"/>',
stadium:'<ellipse cx="12" cy="12" rx="10" ry="7"/><ellipse cx="12" cy="12" rx="5" ry="3"/>',
urban:'<path d="M3 22V7h8v15M11 22V2h10v20M6 11h2m-2 4h2m6-9h4m-4 5h4m-4 5h4"/>',
dam:'<path d="M3 3h7l5 18H3zM15 7q2-3 4 0t4 0M17 13q2-3 4 0"/>'
};
const iconColors={historical:'#98683e',archaeological:'#986044',natural:'#397b53',rural:'#8a8047',urban:'#477d91',cultural:'#975a87',religious:'#357b79'};
function attractionIcon(x){return L.divIcon({className:'attraction-marker',html:'<span style="display:grid;place-items:center;width:28px;height:28px;border:2px solid white;border-radius:50%;box-shadow:0 1px 4px #0006;background:'+ (iconColors[x.primary_category]||'#555')+'"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(glyphs[x.icon_key]||glyphs.heritage)+'</svg></span>',iconSize:[32,32],iconAnchor:[16,16]})}
function borderIcon(){return L.divIcon({className:'border-marker',html:'<span style="display:grid;place-items:center;width:30px;height:30px;border:2px solid white;border-radius:50%;box-shadow:0 1px 4px #0006;background:#88443e"><svg width="22" height="22" viewBox="0 0 32 32" fill="none" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 26V10h9v16M5 13h5v7H5zM2 26h12M16 26V15h3v11M17 15l12-8 2 3-12 8M22 12l2 3M26 9l2 3"/></svg></span>',iconSize:[34,34],iconAnchor:[17,17]})}

// Shared SVG vocabulary, with a small sequence badge on itinerary attractions.
const transportGlyphs={
 airport:'<path d="m12 2 2 2v6l8 5v2l-8-2v5l3 2v1l-5-1-5 1v-1l3-2v-5l-8 2v-2l8-5V4z"/>',
 hotel:'<path d="M3 20V6m0 10h18v4M3 10h6v6m0-4h9a3 3 0 0 1 3 3v1M3 20h18"/>'
};
function itineraryIcon(p,n=0){
 if(p.type==='city')return L.divIcon({className:'city-icon',html:'',iconSize:[9,9],iconAnchor:[4,4]});
 const key=p.type==='attraction'?p.icon_key:p.type;
 const glyph=glyphs[key]||transportGlyphs[key]||glyphs.heritage;
 const color=p.type==='airport'?'#477d91':p.type==='hotel'?'#34473d':iconColors[p.primary_category]||'#98683e';
 const badge=Number.isInteger(n)&&n>0?'<span class="map-sequence-badge">'+n+'</span>':'';
 return L.divIcon({className:'itinerary-svg-marker',html:'<span class="map-icon-circle" style="background:'+color+'"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+glyph+'</svg></span>'+badge,iconSize:[32,32],iconAnchor:[16,16],tooltipAnchor:[16,0]});
}
