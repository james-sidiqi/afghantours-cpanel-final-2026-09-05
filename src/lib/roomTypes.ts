// Presentation only. All reference dimensions are approximate, never a property-specific guarantee.
export type RoomIcon = 'single' | 'twin' | 'double' | 'full' | 'queen' | 'king' | 'triple' | 'quad' | 'two-double' | 'floor' | 'sleeping-bag' | 'tent' | 'unknown';
export type RoomGuide = { key: string; title: string; beds: string; description: string; dimensions?: string; note: string; icon: RoomIcon; roomGuests?: number };
const twinDimensions = 'Approx. 90–100 × 190–200 cm (35–39 × 75–79 in) per bed.';
export const bedSizes = [
 {key:'single',title:'Single / twin',description:'One person, one bed',dimensions:'90–100 × 190–200 cm (35–39 × 75–79 in)'},
 {key:'full',title:'Double / full',description:'One wider, shared bed',dimensions:'135–140 × 190–200 cm (53–55 × 75–79 in)'},
 {key:'queen',title:'Queen',description:'One wider, shared bed',dimensions:'150–160 × 200 cm (59–63 × 79 in)'},
 {key:'king',title:'King',description:'One large, shared bed',dimensions:'180–193 × 200–203 cm (71–76 × 79–80 in)'},
] as const;
export const singleBedRule = 'Single, twin, triple and four-bed rooms use the same single/twin bed size. The number of beds and room occupants changes, not the standard mattress size.';
export const bathroomRule = 'When a room has its own bathroom, it is used by the guests staying in that room. Some guesthouses have bathrooms shared with other rooms. We confirm the bathroom arrangement before booking.';
const sharedDimensions='Double/full, queen and king are different mattress sizes. See the bed-size guide for approximate dimensions.';
export const roomGuides: Record<string, RoomGuide> = {
  twin: {key:'twin', title:'Standard Twin Room', beds:'2 single / twin beds',description:'Two guests, each with their own single/twin bed.',dimensions:twinDimensions,note:'The usual twin-sharing arrangement on scheduled tours.',icon:'twin',roomGuests:2},
  double: {key:'double',title:'Standard Double Room',beds:'1 double / full, queen or king bed',description:'One or two guests in one shared bed. The actual bed size depends on the property.',dimensions:sharedDimensions,note:'A single shared bed, suitable for couples or private-room requests. Exact size is confirmed with the property.',icon:'double'},
  triple: {key:'triple',title:'Standard Triple Room',beds:'3 single / twin beds',description:'Three guests, each with their own single/twin bed.',dimensions:twinDimensions,note:'In some properties the third bed may be a narrower rollaway or folding bed, reducing floor space.',icon:'triple',roomGuests:3},
  floor: {key:'floor',title:'Traditional Afghan Floor-Mattress Room',beds:'Toshak bedding on the floor',description:'Padded floor mattresses laid over woven carpets, typically with pillows and quilts. No raised bed frame.',dimensions:'Approx. 75–85 × 190–200 cm (30–33 × 75–79 in) per mattress.',note:'Common in some regional homestays and mountain guesthouses. Tell us if you have mobility, back or other accessibility needs so we can confirm arrangements before travel.',icon:'floor'},
  single: {key:'single',title:'Single Room',beds:'1 single / twin bed',description:'One guest in one single/twin bed.',dimensions:twinDimensions,note:'Room and bedding details depend on the property.',icon:'single',roomGuests:1},
  quad: {key:'quad',title:'Four-Bed Room',beds:'4 single / twin beds',description:'Four guests, each with their own single/twin bed.',dimensions:twinDimensions,note:'A family or group option; extra beds and space vary by property.',icon:'quad',roomGuests:4},
  full: {key:'full',title:'Double / Full-Bed Room',beds:'1 double / full bed',description:'One wider bed.',dimensions:bedSizes[1].dimensions,note:'Confirm exact bed size with the property.',icon:'full'},
  queen: {key:'queen',title:'Queen-Bed Room',beds:'1 queen bed',description:'One queen-size bed.',dimensions:bedSizes[2].dimensions,note:'Confirm exact bed size with the property.',icon:'queen'},
  king: {key:'king',title:'King-Bed Room',beds:'1 king bed',description:'One king-size bed.',dimensions:bedSizes[3].dimensions,note:'Confirm exact bed size with the property.',icon:'king'},
  twoDouble: {key:'twoDouble',title:'Two Double-Bed Room',beds:'2 double beds',description:'Two large beds in one room. Listed guest capacity may be lower than bed count suggests.',note:'Confirm room occupancy and bed sizes with the property.',icon:'two-double'},
  suite: {key:'suite',title:'Suite',beds:'Bed configuration to be confirmed',description:'A suite arrangement with room layout and bedding confirmed before booking.',note:'A suite does not guarantee a particular bed size or number of beds.',icon:'unknown'},
  sleepingBag: {key:'sleepingBag',title:'Sleeping Bag',beds:'Individual sleeping bag',description:'For expedition and trekking nights when sleeping bags are appropriate. Bedding and insulation requirements depend on season and route.',note:'Confirm whether you need to bring your own sleeping bag and sleeping mat before traveling.',icon:'sleeping-bag'},
  tent: {key:'tent',title:'Tent Camping',beds:'Camping accommodation by arrangement',description:'For selected treks and expedition routes where overnight camping is appropriate.',note:'Tent capacity, camping equipment, bedding, and overnight arrangements are confirmed individually in your proposal.',icon:'tent'},
  standard: {key:'standard',title:'Standard Room',beds:'Bed configuration to be confirmed',description:'Room configuration depends on the property.',note:'Our team confirms whether separate or shared beds are available.',icon:'unknown'},
};
export const featuredRoomGuides = [roomGuides.single,roomGuides.twin,roomGuides.triple,roomGuides.quad,roomGuides.double,roomGuides.floor];
export const expeditionRoomGuides = [roomGuides.sleepingBag,roomGuides.tent];
export const tourRoomGuides = [roomGuides.twin,roomGuides.double];
export const roomGuideDisclaimer = 'All bed dimensions are approximate reference guides, not property-specific measurements. Bed sizes, mattress firmness, bed frames and room layouts vary between city hotels and regional guesthouses. Exact sleeping arrangements are subject to property availability and confirmation in your written proposal.';
const aliases: Record<string,string> = {two_twins:'twin',twin:'twin',double:'double',full:'full',queen:'queen',king:'king',three_twins:'triple',triple_twins:'triple',triple:'triple',single_twin:'single',single:'single',four_twins:'quad',quad_twins:'quad',two_doubles:'twoDouble',suite:'suite',standard:'standard',toshak:'floor',floor_mattress:'floor',traditional_floor:'floor',sleeping_bag:'sleepingBag',tent:'tent',tent_camping:'tent',camping:'tent'};
export function getRoomGuide(type: unknown): RoomGuide {
  const key=String(type || '').trim().toLowerCase().replace(/[\s-]+/g,'_');
  return roomGuides[aliases[key] || 'standard'];
}
export function propertyRoomGuides(rooms: unknown) {
  if(!Array.isArray(rooms)) return [];
  // Keep the catalog's actual max_occupancy. Never infer capacity from icon or bed count.
  const result: {guide: RoomGuide; occupancy: number | null; roomType: string}[]=[];
  const seen=new Set<string>();
  for(const room of rooms){
    const guide=getRoomGuide(room.room_type);
    const n=Number(room.max_occupancy);
    const occupancy=Number.isInteger(n)&&n>0?n:null;
    const key=guide.key+':'+String(occupancy);
    if(seen.has(key))continue;
    seen.add(key);result.push({guide,occupancy,roomType:String(room.room_type||'standard')});
  }
  return result;
}
