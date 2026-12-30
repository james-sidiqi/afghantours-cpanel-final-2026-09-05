// Presentation only. All reference dimensions are approximate, never a property-specific guarantee.
export type RoomGuide = { key: string; title: string; beds: string; description: string; dimensions?: string; note: string; icon: 'single' | 'twin' | 'double' | 'triple' | 'quad' | 'two-double' | 'floor' | 'unknown' };
const twinDimensions = 'Approx. 90–100 × 190–200 cm (35–39 × 75–79 in) per bed.';
export const roomGuides: Record<string, RoomGuide> = {
  twin: {key:'twin', title:'Standard Twin Room', beds:'2 single / twin beds',description:'Sleeps 2 guests in two separate beds.',dimensions:twinDimensions,note:'The usual twin-sharing arrangement on scheduled tours.',icon:'twin'},
  double: {key:'double',title:'Standard Double Room',beds:'1 shared double, queen or king bed',description:'Sleeps 1–2 guests in one large bed.',dimensions:'Approx. 150–180 × 200 cm (59–71 × 79 in) for typical queen/king beds; some double beds may be smaller.',note:'A single shared bed, suitable for couples or private-room requests. Exact size is confirmed with the property.',icon:'double'},
  triple: {key:'triple',title:'Standard Triple Room',beds:'3 separate single / twin beds',description:'Sleeps 3 guests in separate beds.',dimensions:twinDimensions,note:'In some properties the third bed may be a narrower rollaway or folding bed, reducing floor space.',icon:'triple'},
  floor: {key:'floor',title:'Traditional Afghan Floor-Mattress Room',beds:'Toshak bedding on the floor',description:'Padded floor mattresses laid over woven carpets, typically with pillows and quilts. No raised bed frame.',dimensions:'Approx. 75–85 × 190–200 cm (30–33 × 75–79 in) per mattress.',note:'Common in some regional homestays and mountain guesthouses. Tell us if you have mobility, back or other accessibility needs so we can confirm arrangements before travel.',icon:'floor'},
  single: {key:'single',title:'Single Room',beds:'1 single / twin bed',description:'One separate bed for one guest.',dimensions:twinDimensions,note:'Room and bedding details depend on the property.',icon:'single'},
  quad: {key:'quad',title:'Four-Bed Room',beds:'4 separate single / twin beds',description:'Four separate beds where available.',dimensions:twinDimensions,note:'A family or group option; extra beds and space vary by property.',icon:'quad'},
  twoDouble: {key:'twoDouble',title:'Two Double-Bed Room',beds:'2 double beds',description:'Two large beds in one room. Listed guest capacity may be lower than bed count suggests.',note:'Confirm room occupancy and bed sizes with the property.',icon:'two-double'},
  suite: {key:'suite',title:'Suite',beds:'Bed configuration to be confirmed',description:'A suite arrangement with room layout and bedding confirmed before booking.',note:'A suite does not guarantee a particular bed size or number of beds.',icon:'unknown'},
  standard: {key:'standard',title:'Standard Room',beds:'Bed configuration to be confirmed',description:'Room configuration depends on the property.',note:'Our team confirms whether separate or shared beds are available.',icon:'unknown'},
};
export const featuredRoomGuides = [roomGuides.twin,roomGuides.double,roomGuides.triple,roomGuides.floor];
export const roomGuideDisclaimer = 'All bed dimensions are approximate reference guides, not property-specific measurements. Bed sizes, mattress firmness, bed frames and room layouts vary between city hotels and regional guesthouses. Exact sleeping arrangements are subject to property availability and confirmation in your written proposal.';
const aliases: Record<string,string> = {two_twins:'twin',twin:'twin',double:'double',queen:'double',king:'double',three_twins:'triple',triple_twins:'triple',triple:'triple',single_twin:'single',single:'single',four_twins:'quad',quad_twins:'quad',two_doubles:'twoDouble',suite:'suite',standard:'standard',toshak:'floor',floor_mattress:'floor',traditional_floor:'floor'};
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
