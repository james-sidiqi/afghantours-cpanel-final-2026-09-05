"""Define guest-facing itinerary stages independently of city-reference geometry."""
import collections
def apply_hotel_continuity(days, points):
    groups=collections.defaultdict(list)
    for day in days: groups[day['tour_code']].append(day)
    for code, group in groups.items():
        group.sort(key=lambda d:d['day'])
        assert [d['day'] for d in group]==list(range(1,len(group)+1))
        previous=None
        for i, day in enumerate(group):
            first=i==0; final=i==len(group)-1
            origin=day.get('reference_start_id',day['start_id'])
            dest=day.get('reference_end_id',day['end_id'])
            assert origin in points and dest in points
            if previous: assert previous['hub_id']==origin
            changed=previous is None or previous['hub_id']!=dest
            hotel=({'slot_id':f'{code}-stay-{day["day"]:02d}','hub_id':dest,'hotel_id':None,'status':'selection_required','stay_type':'departure_day_use_pending' if final else 'overnight'} if changed else dict(previous))
            start_hotel=None if first else dict(previous)
            end_hotel=None if final else dict(hotel)
            stages=[]
            def stage(kind,**kwargs): stages.append(dict(type=kind,**kwargs))
            def visit(ids,optional=False):
                if ids: stage('sightseeing',attraction_ids=ids,optional=optional,selection_required=True)
            ids=day['attraction_ids']
            # Stop order follows existing catalog; split by the attraction's hub if known.
            pre=[k for k in ids if points.get(k,{}).get('hub_id')==origin and origin!=dest]
            post=[k for k in ids if k not in pre]
            if first:
                stage('airport_arrival',location_id='KBLA')
                stage('airport_pickup',from_id='KBLA',to_hotel_slot=hotel['slot_id'])
                stage('hotel_check_in',hotel_slot=hotel['slot_id'])
                visit(ids,True)
                if ids: stage('return_to_hotel',hotel_slot=hotel['slot_id'],optional=True)
            elif origin!=dest:
                stage('hotel_departure',hotel_slot=previous['slot_id'])
                visit(pre,True)
                stage('intercity_transfer',from_hub_id=origin,to_hub_id=dest,mode=day['mode'],from_hotel_slot=previous['slot_id'],to_hotel_slot=hotel['slot_id'],status='route_and_mode_review_required')
                stage('hotel_arrival',hotel_slot=hotel['slot_id'],status='day_use_or_luggage_stop_required' if final else 'check_in_required')
                visit(post,True)
                if post: stage('return_to_hotel',hotel_slot=hotel['slot_id'],optional=True)
            else:
                stage('start_at_previous_hotel',hotel_slot=previous['slot_id'])
                visit(ids,day['mode']=='unresolved' or final)
                if ids: stage('return_to_hotel',hotel_slot=hotel['slot_id'],optional=day['mode']=='unresolved' or final)
            if final:
                assert dest=='KBLC',f'{code} final day not in Kabul'
                stage('hotel_checkout_or_luggage_collection',hotel_slot=hotel['slot_id'])
                stage('departure_airport_transfer',from_hotel_slot=hotel['slot_id'],to_id='KBLA',status='hotel_and_terminal_route_required')
                stage('airport_departure',location_id='KBLA')
            else:
                stage('overnight',hotel_slot=hotel['slot_id'])
            day['reference_start_id']=origin;day['reference_end_id']=dest
            day['start_id']='KBLA' if first else None
            day['end_id']='KBLA' if final else None
            day['guest_plan']={'start':{'type':'airport','location_id':'KBLA'} if first else {'type':'hotel','hotel_slot':start_hotel['slot_id'],'hotel_id':None},'end':{'type':'airport','location_id':'KBLA'} if final else {'type':'hotel','hotel_slot':hotel['slot_id'],'hotel_id':None},'start_hotel':start_hotel,'overnight_hotel':end_hotel,'departure_hotel':dict(hotel) if final else None,'stages':stages,'status':'hotel_selection_required','distance_km':None}
            day['reference_geometry_only']=True
            day['notes']=[n for n in day['notes'] if not n.startswith('Guest route:')]
            day['notes'].insert(0,'Guest route: hotel continuity required; city-center geometry is reference only and excluded from guest-route totals.')
            if final and changed:day['notes'].insert(1,'Final-day return to Kabul needs a selected Kabul hotel/day-use or luggage stop before airport transfer; no additional hotel night is assumed.')
            previous=end_hotel
    return days

if __name__=='__main__':
    import sys,json,pathlib
    p=pathlib.Path(sys.argv[1]); d=json.loads(p.read_text())
    apply_hotel_continuity(d['days'],d['points'])
    d['schema']='afghantours.daily-route-review.v2'
    p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
