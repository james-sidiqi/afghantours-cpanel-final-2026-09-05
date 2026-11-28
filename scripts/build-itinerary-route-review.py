#!/usr/bin/env python3
"""Build review-only road geometry and daily manifests from AfghanTours catalog.
No approved routes or production files are modified. Requires local GraphHopper.
"""
import argparse,csv,json,pathlib,collections,math,urllib.request,urllib.parse,datetime
from itinerary_hotel_continuity import apply_hotel_continuity
p=argparse.ArgumentParser();p.add_argument('--repo',required=True);p.add_argument('--output',required=True);a=p.parse_args()
repo=pathlib.Path(a.repo);out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=True)
def read(f):return list(csv.DictReader(open(repo/'data'/f,encoding='utf-8-sig')))
loc={x['location_code']:x for x in read('locations.csv') if x['type']=='destination'}
att={x['attraction_code']:x for x in read('attractions_master.csv') if x['is_active']=='1'}
# The only explicit owner correction used in this batch.
if 'HER-002' in att:att['HER-002']=dict(att['HER-002'],latitude='34.3458',longitude='62.1887')
points={**loc,**att}
def coord(k):
 x=points[k];return [float(x['longitude']),float(x['latitude'])]
def d(a,b):
 lon,lat,x,y=map(math.radians,[*a,*b]);return 6371000*2*math.asin(min(1,math.sqrt(math.sin((lat-y)/2)**2+math.cos(lat)*math.cos(y)*math.sin((lon-x)/2)**2)))
slug={x['slug']:k for k,x in loc.items()};slug['mazar-e-sharif']='MAZC'
variants=read('geo/route-variants.csv');vg=collections.defaultdict(list)
for x in variants:vg[frozenset([x['endpoint_a'],x['endpoint_b']])].append(x)
tracks=collections.defaultdict(list)
for f in json.load(open(repo/'data/geo/routes.geojson'))['features']:tracks[f['properties']['variant_id']].append(f)
matrix={(x['from_code'],x['to_code']):x for x in read('route_matrix.csv') if x['is_active']=='1'}
features={};failures={}
def leg(k,l):
 if k==l:return None
 rid=k+'--'+l
 if rid in features or rid in failures:return rid
 a,b=coord(k),coord(l)
 try:
  vs=vg.get(frozenset((k,l)),[]); preferred=[x for x in vs if x['preferred']=='1']
  v=preferred[0] if len(preferred)==1 else vs[0] if len(vs)==1 else None
  if len(vs)>1 and not preferred:
   failures[rid]='Alternative Garmin routes need selection';return rid
  if v and v['measured_distance_km'] and tracks[v['variant_id']]:
   cs=[]
   for f in tracks[v['variant_id']]:
    c=f['geometry']['coordinates']; fwd=d(a,c[0][:2])+d(b,c[-1][:2]);rev=d(a,c[-1][:2])+d(b,c[0][:2])
    cs.append((min(fwd,rev),c if fwd<=rev else list(reversed(c)),f['properties'].get('id','')))
   _,c,track=min(cs,key=lambda x:x[0])
   props={'id':rid,'from_id':k,'to_id':l,'source':'existing_gpx','variant_id':v['variant_id'],'track_id':track,'distance_km':float(v['measured_distance_km']),'estimated_drive_minutes':None,'source_alignment_status':v['alignment_status'],'operational_status':'existing_matrix' if (k,l) in matrix else 'review_required','endpoint_offset_m':[round(d(a,c[0][:2])),round(d(b,c[-1][:2]))]}
   geom={'type':'LineString','coordinates':c}
  else:
   q=[('profile','car'),('points_encoded','false'),('instructions','false'),('point',str(a[1])+','+str(a[0])),('point',str(b[1])+','+str(b[0]))]
   with urllib.request.urlopen('http://127.0.0.1:8989/route?'+urllib.parse.urlencode(q),timeout=20) as f:r=json.load(f)['paths'][0]
   geom=r['points'];sn=r['snapped_waypoints']['coordinates']
   props={'id':rid,'from_id':k,'to_id':l,'source':'local_graphhopper','distance_km':round(r['distance']/1000,3),'estimated_drive_minutes':round(r['time']/60000,1),'operational_status':'review_required','endpoint_offset_m':[round(d(a,sn[0])),round(d(b,sn[-1]))]}
  assert geom['type']=='LineString' and len(geom['coordinates'])>1
  props['endpoint_review']=max(props['endpoint_offset_m'])>500
  features[rid]={'type':'Feature','properties':props,'geometry':geom}
 except Exception as e:failures[rid]=str(e)[:300]
 return rid
tours={x['tour_code']:x for x in read('tours.csv')}
days=[];last={}
airports={x['location_code']:x for x in read('locations.csv') if x['type']=='airport'}
arrival_airport=airports['KBLA']
arrival_point={'name':arrival_airport['name'],'coordinates':[float(arrival_airport['longitude']),float(arrival_airport['latitude'])],'type':'airport'}
# Arrival is a required itinerary stage, not a confirmed road leg until the hotel is assigned.

# Explicit flight transfers or unresolved mode. No inferred road across a flight.
flight={('ADTS','3'),('ADTS','5'),('ADTF','3'),('ADTF','5'),('TGHT','3'),('TGHT','6'),('KTDE','3'),('KTDE','5'),('TSRA','5'),('TSRA','7')}
choice={('BUZE','3'),('BUZE','8'),('SUMC','3'),('WNTC','3'),('TSRA','10'),('TTWC','2'),('TTWC','15')}
# Some listed attractions are alternatives, or represent broad landscapes/route corridors rather than a vehicle stop.
ambiguous={('WKND','3'),('SUMC','5'),('WNTC','5'),('WNTC','9'),('BSKI','3'),('BUZE','5'),('TTWC','5'),('TTWC','6'),('TTWC','7'),('TTWC','8'),('TTWC','9'),('TTWC','10'),('TTWC','11')}
corridor={'PRW-001','WRD-001','BMY-005','BDK-001','BDK-002','BDK-003','PJR-002','KDZ-001'}
for x in read('tour_itinerary.csv'):
 if x['is_active']!='1':continue
 code=x['tour_code'];num=x['day_number'];key=(code,num);end=slug.get(x['overnight_hub']);start=last.get(code,end);last[code]=end
 ids=[k for k in x['attraction_codes'].split('|') if k];known=[k for k in ids if k in points];unknown=[k for k in ids if k not in points]
 notes=['Reference city centers, not hotel or airport transfers; attraction coordinates and ordering provisional.']
 mode='road';legs=[];seq=[]
 if key in ambiguous:
  mode='unresolved';notes.append('Alternative attractions, variable event location or non-driving activity; select actual stops first.')
 elif not start or not end:
  mode='unresolved';notes.append('Unknown overnight destination.')
 elif key in flight or key in choice:
  mode='flight_expected' if key in flight else 'road_or_flight'
  notes.append('Intercity mode/flight connection requires confirmation; no implied flight path.')
  if key==('TSRA','5'):
   legs.append(leg(start,'KBLC'));notes.append('Road leg to Kabul followed by unconfirmed flight.')
  base=start if key==('KTDE','5') else end
  local=[k for k in known if att[k].get('location_code')==base and k not in corridor]
  if local:seq=[base,*local,base]
  if key in choice and start!=end:notes.append('Road alternative stored separately, not selected.');legs_choice=[leg(start,end)]
  else:legs_choice=[]
 else:
  stops=[k for k in known if k not in corridor]
  if start!=end:
   # Do not force arbitrary listed cross-region detours on transfer days.
   pre=[k for k in stops if att[k].get('location_code')==start]
   post=[k for k in stops if att[k].get('location_code')==end]
   extra=[k for k in stops if k not in pre+post]
   if extra:notes.append('Unresolved en-route stops: '+', '.join(extra))
   seq=[start,*pre,end,*post,end]
  elif stops:seq=[start,*stops,end]
  else:notes.append('No defined driving stops; airport/hotel transfer not inferred.')
 if any(k in corridor for k in known):notes.append('Broad area/corridor waypoints excluded from driving legs: '+', '.join(k for k in known if k in corridor))
 if unknown:notes.append('Missing IDs: '+', '.join(unknown))
 for k,l in zip(seq,seq[1:]):
  if k!=l:legs.append(leg(k,l))
 legs=[k for k in legs if k]
 missing=[k for k in legs if k in failures]
 available=[k for k in legs if k in features]
 state='candidate_geometry' if available and not missing else 'partial' if available else 'stops_only'
 days.append({'tour_code':code,'tour_slug':x['tour_slug'],'tour_active':tours.get(code,{}).get('is_active')=='1','day':int(num),'title':x['title'],'start_id':start,'end_id':end,'attraction_ids':ids,'candidate_stop_order':seq,'mode':mode,'status':state,'leg_ids':available,'missing_leg_ids':missing,'road_alternative_leg_ids':legs_choice if mode=='road_or_flight' else [],'candidate_distance_km':round(sum(features[k]['properties']['distance_km'] for k in available),2) if available else None,'notes':notes})
 # Preserve reference-city sightseeing geometry separately from real hotel transfers.
 if num=='1' and start=='KBLC':
  day=days[-1]
  day['arrival']={'airport_id':'KBLA','hotel_id':None,'transfer_leg_id':None,'transfer_distance_km':None,'status':'hotel_selection_required','stages':[{'type':'airport_arrival','location_id':'KBLA'},{'type':'airport_pickup_and_transfer','from_id':'KBLA','to_role':'selected_hotel','status':'pending_hotel'},{'type':'hotel_check_in','location_role':'selected_hotel'},{'type':'sightseeing','optional':True,'attraction_ids':ids},{'type':'return_to_hotel','location_role':'selected_hotel','optional':True}]}
  day['notes'].insert(0,'Day 1 begins with airport pickup and hotel check-in. Hotel not selected; airport transfer and hotel return distances are not included. Sightseeing geometry uses city reference endpoints only.')
# Supplement the missing major network with named, catalog-only endpoints.
priority=[('KBLC','PRW-002'),('PRW-002','PJR-001'),('MAZC','BMYC'),('MAZC','BAL-002'),('MAZC','SAM-001'),('KBLC','SAM-001'),('KDZC','TKH-001'),('TKH-001','FAIC'),('KBLC','KBL-008'),('KBL-008','KBL-012'),('JBDC','NGH-002'),('JBDC','NGH-003'),('JBDC','NGH-001'),('KDRC','LSGC'),('LSGC','HLM-002'),('MAZC','MYMC'),('MYMC','HERC')]
for k,l in priority:
 if k in points and l in points:leg(k,l);leg(l,k)
def dump(name,obj):(out/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
icon_keys=json.load(open(repo/'data/geo/attraction-icons.json'))
manifest_points={**{k:{'name':x['name'],'coordinates':coord(k),'type':'attraction' if k in att else 'city',**({'hub_id':x['location_code'],'icon_key':icon_keys.get(k,'heritage'),'primary_category':x['primary_category']} if k in att else {})} for k,x in points.items()},'KBLA':arrival_point}
manifest_points.update(json.load(open(repo/'data/geo/public-airports.json')))
apply_hotel_continuity(days,manifest_points)
dump('daily-itinerary-review.json',{'schema':'afghantours.daily-route-review.v2','status':'review_only','source':'OpenStreetMap contributors / Geofabrik Afghanistan 2026-11-27 / GraphHopper 11.1; existing GPX tracks','days':days,'points':manifest_points,'failed_legs':failures})
dump('candidate-route-legs.geojson',{'type':'FeatureCollection','features':list(features.values())})
summary={'days':len(days),'active_tour_days':sum(x['tour_active'] for x in days),'coverage':dict(collections.Counter(x['status'] for x in days)),'active_coverage':dict(collections.Counter(x['status'] for x in days if x['tour_active'])),'legs':len(features),'source_counts':dict(collections.Counter(x['properties']['source'] for x in features.values())),'endpoint_review':sum(x['properties']['endpoint_review'] for x in features.values()),'failed_legs':len(failures),'failures':failures,'status':'review_only'}
dump('batch-summary.json',summary)
print(json.dumps(summary,indent=2))
