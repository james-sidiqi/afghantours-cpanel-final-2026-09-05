# AfghanTours map standard

All active Astro map embeds use MapLibre GL: the homepage, destinations, province and regional guides, travel hubs, experiences and individual activities, and legacy plus 2027-review itinerary pages. The three former Leaflet components remain in the source as unused legacy components; they are not used by these routes. No live or customer data source changes are involved.

The geographic atlas begins from locally hosted reviewed province polygons, uses their derived country footprint for its mask, and loads the local main-road and reference-track layers on demand. It does not wait for an external tile style or glyph provider. Airports and border crossings are geographic references, not confirmation of services or passenger access. Experience planning hubs are distinguished from exact venues. Unverified destinations do not receive invented coordinates.

The SVG renderer is a compatibility fallback for unavailable WebGL or failed initialization. It uses the same polygons, road layers, selected-place cards, links, and route data. Tour route lines are explicitly differentiated: recorded reference tracks, schematic road connections, and schematic flight connections. A reference track is not an approved navigation route; new 2027 itineraries with schematicOnly keep that restriction until their routes are reviewed. Map location details open in a new tab.

All public maps keep appropriate map-data attribution (including geoBoundaries and OpenStreetMap). Photos and crossing-access claims remain separately governed by the owner-approved catalog. No external tracking service or remote tile API is needed for the primary atlas.
