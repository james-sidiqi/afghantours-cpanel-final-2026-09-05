/*
 * Public map whitelist (atlas handoff 2026-11-29):
 * This script writes only public-safe JSON/GeoJSON under public/data/maps.
 * Do not copy atlas review files, candidate routes, distance matrices, hotel
 * layers, supplier rates, or operational_review / source_rule fields.
 * Garmin tracks in data/garmin_tracks.csv are currently is_operational=0 and
 * must not be published as the public road layer. Keep using the reviewed
 * reference tracks already in public/data/maps/afghanToursReviewedRoutes.geojson.
 * Attraction coordinate updates from the atlas remain unpublished unless
 * operational_review_status is approved (only Tape Maranjan is approved, and
 * its public coordinates already match). Hotels layer stays off.
 */
import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";

const root = process.cwd();
const outDir = path.join(root, "public", "data", "maps");
fs.mkdirSync(outDir, { recursive: true });

function readCsv(relativePath) {
  return parse(fs.readFileSync(path.join(root, relativePath), "utf8"), {
    columns: true,
    skip_empty_lines: true,
    bom: true,
  });
}

function numberOrNull(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

const provinces = readCsv("data/provinces.csv").map((p) => ({
  code: p.province_code,
  name: p.province_name,
  slug: p.province_slug,
  region: p.region,
  short_blurb: p.short_blurb,
  center_lat: numberOrNull(p.center_lat),
  center_lon: numberOrNull(p.center_lon),
  cover_image_path: p.cover_image_path,
  map_image_path: p.map_image_path,
  is_featured: ["1", "TRUE", "true", "yes"].includes(String(p.is_featured)),
}));

const attractions = readCsv("data/attractions_master.csv")
  .filter((a) => a.latitude && a.longitude && !["0", "FALSE", "false"].includes(String(a.is_active)))
  .map((a) => ({
    code: a.attraction_code,
    name: a.name,
    slug: a.slug,
    province_code: a.province_code,
    province_slug: a.province_slug,
    location_code: a.location_code,
    category: a.category,
    primary_category: a.primary_category,
    desc_short: a.desc_short,
    latitude: numberOrNull(a.latitude),
    longitude: numberOrNull(a.longitude),
    hero_image: a.hero_image,
    card_image: a.card_image,
    priority_level: a.priority_level,
    tourism_status: a.tourism_status,
    access_difficulty: a.access_difficulty,
    season_start: a.season_start,
    season_end: a.season_end,
  }))
  .filter((a) => a.latitude !== null && a.longitude !== null);

const locations = readCsv("data/locations.csv").filter(l => l.type !== "airport" || l.is_active === "1").map((l) => ({
  code: l.location_code,
  name: l.name,
  type: l.type,
  parent_code: l.parent_code,
  slug: l.slug,
  is_hub: String(l.is_hub).toUpperCase() === "TRUE" || l.is_hub === "1",
  is_active: l.is_active === "1",
  image_path: l.image_path,
  map_image_path: l.map_image_path,
  latitude: numberOrNull(l.latitude),
  longitude: numberOrNull(l.longitude),
  airport_image_path: l.airport_image_path,
}));

fs.writeFileSync(path.join(outDir, "afghanToursProvinces.json"), JSON.stringify(provinces, null, 2));
fs.writeFileSync(path.join(outDir, "afghanToursAttractions.json"), JSON.stringify(attractions, null, 2));
fs.writeFileSync(path.join(outDir, "afghanToursLocations.json"), JSON.stringify(locations, null, 2));

fs.copyFileSync(path.join(root,"data/geo/public-airports.json"),path.join(outDir,"afghanToursAirports.json"));
fs.copyFileSync(path.join(root,"data/geo/afghanistan-national.geojson"),path.join(outDir,"afghanistan-boundary.geojson"));
fs.copyFileSync(path.join(root,"src/lib/afghanistanMapMask.js"),path.join(outDir,"afghanistan-mask.js"));
fs.copyFileSync(path.join(root,"data/geo/afghantours-regions.geojson"),path.join(outDir,"afghantours-regions.geojson"));
fs.copyFileSync(path.join(root,"data/geo/afghantours-provinces.geojson"),path.join(outDir,"afghantours-provinces.geojson"));

// National map: reviewed reference road tracks only. A variant is included when the
// owner approved its averaged distance or marked it preferred in data/geo/route-variants.csv.
// None is an approved operational/quotation route (all is_active=0); the map labels them as
// recorded reference tracks subject to confirmation. One direction per variant, simplified.
function simplify(coords, tolerance) {
  if (coords.length < 3) return coords;
  const sq = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const segSq = (p, a, b) => {
    let [x, y] = a; let dx = b[0] - x, dy = b[1] - y;
    if (dx || dy) { const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy); if (t > 1) { x = b[0]; y = b[1]; } else if (t > 0) { x += dx * t; y += dy * t; } }
    return (p[0] - x) ** 2 + (p[1] - y) ** 2;
  };
  const keep = new Uint8Array(coords.length); keep[0] = keep[coords.length - 1] = 1;
  const stack = [[0, coords.length - 1]]; const tol = tolerance * tolerance;
  while (stack.length) {
    const [first, last] = stack.pop(); let max = 0, index = 0;
    for (let i = first + 1; i < last; i++) { const d = segSq(coords[i], coords[first], coords[last]); if (d > max) { max = d; index = i; } }
    if (max > tol) { keep[index] = 1; stack.push([first, index], [index, last]); }
  }
  return coords.filter((_, i) => keep[i]).map(([lon, lat]) => [Number(lon.toFixed(5)), Number(lat.toFixed(5))]);
}
const reviewedVariants = new Map(readCsv("data/geo/route-variants.csv")
  .filter((v) => v.alignment_status === "owner_approved_average" || v.preferred === "1")
  .map((v) => [v.variant_id, v]));
const trackSource = JSON.parse(fs.readFileSync(path.join(root, "data/geo/routes.geojson"), "utf8"));
const seenVariants = new Set();
const reviewedTracks = { type: "FeatureCollection", features: [] };
for (const feature of trackSource.features) {
  const id = feature.properties?.variant_id;
  if (!reviewedVariants.has(id) || seenVariants.has(id) || feature.geometry?.type !== "LineString") continue;
  seenVariants.add(id);
  const name = String(feature.properties.name || id).replace(/\s+-\s+/g, " – ").replace(/\bN\. Route\b/, "north route").replace(/\bS\. Route\b/, "south route");
  reviewedTracks.features.push({
    type: "Feature",
    properties: { id, name, status: "reference_track_subject_to_confirmation" },
    geometry: { type: "LineString", coordinates: simplify(feature.geometry.coordinates, 0.0008) },
  });
}
fs.writeFileSync(path.join(outDir, "afghanToursReviewedRoutes.geojson"), JSON.stringify(reviewedTracks));
console.log(`Wrote ${reviewedTracks.features.length} reviewed reference road tracks.`);

console.log(`Wrote ${provinces.length} provinces.`);
console.log(`Wrote ${attractions.length} attractions with coordinates.`);
console.log(`Wrote ${locations.length} locations.`);
