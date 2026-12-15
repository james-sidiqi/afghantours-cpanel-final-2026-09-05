import fs from 'node:fs';
import {parse} from 'csv-parse/sync';
const source=fs.readFileSync('src/components/VehicleCatalog.astro','utf8');
const rows=parse(fs.readFileSync('data/ground_transport.csv','utf8'),{columns:true,skip_empty_lines:true});
const matrix=[...source.matchAll(/\{ name: '([^']+)', tier: '([^']+)', group: '([^']+)'([^\n]+)\}/g)].map(([,name,tier,group,rest])=>{
 const id=rest.match(/capacityId: '([^']+)'/)?.[1],catalog=rows.find(r=>r.transport_id===id),confirmed=['Budget Taxi','Budget Sedan','Budget SUV'].includes(name),shared=rest.includes('shared: true');
 return {name,tier,group,service:shared?'shared, per booked seat':'private',driver_seats:confirmed?1:null,physical_passenger_seats:confirmed?4:null,recommended_passengers:confirmed?'1–3':null,guided_guests:confirmed?2:null,guide_seats:confirmed?1:null,catalog_limit_uninterpreted:catalog?.max_pax_per_vehicle||null,status:confirmed?'Owner confirmed in AT-007 brief':'Physical/recommended/guide allocation awaiting confirmation',luggage:'Confirm for route and group'};
});
fs.writeFileSync('docs/at-punch-list/vehicle-capacity-matrix.json',JSON.stringify(matrix,null,2)+'\n');console.log(matrix.length+' existing offerings documented; no pricing/catalog-cost changes.');
