// The country boundary is a display mask, not an assertion about border access.
const boundaryCache = new Map();
export async function addAfghanistanMask(L, map, boundaryUrl = '/data/maps/afghanistan-boundary.geojson') {
  if (!boundaryCache.has(boundaryUrl)) {
    boundaryCache.set(boundaryUrl, fetch(boundaryUrl).then(r => {
      if (!r.ok) throw new Error('Afghanistan boundary unavailable: ' + r.status);
      return r.json();
    }).catch(error => { boundaryCache.delete(boundaryUrl); throw error; }));
  }
  const boundary = await boundaryCache.get(boundaryUrl);
  const pane = map.getPane('afghanistan-mask') || map.createPane('afghanistan-mask');
  pane.style.zIndex = '450';
  pane.style.pointerEvents = 'none';
  const world = [[-85,-180],[-85,180],[85,180],[85,-180]];
  const holes = boundary.features.flatMap(f => {
    const g=f.geometry;
    const polygons=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
    return polygons.map(p => p[0].map(([lon,lat])=>[lat,lon]));
  });
  if (!holes.length) throw new Error('Missing national boundary polygon');
  const mask=L.polygon([world,...holes],{
    pane:'afghanistan-mask',stroke:false,fill:true,fillColor:'#343b40',
    fillOpacity:1,fillRule:'evenodd',interactive:false,smoothFactor:0.2,
    className:'afghanistan-exterior-mask'
  }).addTo(map);
  L.geoJSON(boundary,{pane:'afghanistan-mask',interactive:false,style:{
    color:'#c3b58f',weight:1.2,opacity:0.9,fill:false,smoothFactor:0.2
  }}).addTo(map);
  map.attributionControl?.addAttribution('Boundary: geoBoundaries (CC BY 4.0)');
  return mask;
}
