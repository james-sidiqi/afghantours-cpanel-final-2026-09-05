# Daily itinerary routing — review only

Generated from the catalog on 2026-11-28 using local GraphHopper 11.1 and existing GPX tracks.
This directory is not a public website build input and is not approved for quotation, routing or dispatch.
City endpoints are reference points, not hotel or terminal entrances. Attraction ordering follows the catalog's provisional order; optional visits require selection. No flight geometry or schedule is implied.
Routes with endpoint offsets over 500 m are flagged. Route geometry, road suitability, local conditions and vehicle access require review. A route marked existing_matrix refers to an existing active matrix connection, not fresh operational validation.
No private office or hotel coordinates are included.
OSM-derived route data: © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright).
Source snapshot: https://download.geofabrik.de/asia/afghanistan/afghanistan-261127.osm.pbf
OSM-derived route geometry and associated derived data in these files are available under ODbL 1.0; existing GPX track geometry is separately identified by source=existing_gpx and retains its existing provenance. No change to original GPX files.
Reproduce: run scripts/build-itinerary-route-review.py --repo PATH --output PATH against a local GraphHopper car profile on 127.0.0.1:8989.

## Guest itinerary continuity (v2)
Day 1 begins at KBLA, then airport pickup, selected hotel check-in, optional sightseeing, and hotel overnight. Consecutive days share the same hotel stay slot until the overnight hub changes. The final day ends at KBLA after hotel pickup; no final overnight is assumed. Five itineraries return to Kabul on their final day and require a selected Kabul hotel/day-use or luggage stop before airport transfer. Guest distance remains null until actual accommodation and access points are selected and routes calculated. City-reference legs are retained for review only and hidden by default in the preview; they are not guest pickup/drop-off legs. The original route matrix and approved GPX data remain unchanged.
