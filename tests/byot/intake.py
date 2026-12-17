from pathlib import Path
import json,urllib.request,urllib.parse,urllib.error,uuid,hashlib,subprocess,os
base=os.environ.get('BYOT_TEST_URL','http://127.0.0.1:3000');private=Path(os.environ['BYOT_TEST_PRIVATE']);docroot=Path(os.environ['BYOT_TEST_DOCROOT']);assert urllib.parse.urlsplit(base).hostname in ['127.0.0.1','localhost'];assert (private/'TEST-ONLY-SYNTHETIC').read_text()=='BYOT isolated synthetic fixture';store=private/'booking/inquiries.jsonl'
plan={'schema':'byot-plan-v2','days':5,'month':'','adults':2,'children':0,'rooms':None,'transport':'standard','accommodation':'premium','flights':'yes','meals':'all-inclusive','provinces':['BMY','KBL'],'attractions':['BMY-001'],'activities':['ACT-SKI'],'experiences':['cultural:afghan-weddings']}
if os.environ.get('BYOT_LONG_WISHLIST')=='1':
 catalog=json.loads((docroot/'data/byot-options.json').read_text());plan['attractions']=sorted(catalog['attractions'])[:45];assert len(plan['attractions'])>40;plan['preferred_dates']='Early June 2027, flexible by a week';plan['month']=''
key=str(uuid.uuid4());payload={'flow':'custom','entity_type':'custom','entity_name':'Build My Tour','entity_slug':'build-my-tour','format':'json','name':'Synthetic Builder Review','email':'builder-review@example.test','source_url':base+'/custom-requests/','message':'Synthetic incomplete wishlist; no activity quantities yet.','submission_key':key,'byot_plan':json.dumps(plan)}
def rows():return [json.loads(l) for l in store.read_text().splitlines()] if store.exists() else []
def post(p):
 req=urllib.request.Request(base+'/tour-inquiry.php',data=urllib.parse.urlencode(p).encode(),headers={'Accept':'application/json'})
 try:
  with urllib.request.urlopen(req) as r:return r.status,json.loads(r.read())
 except urllib.error.HTTPError as e:return e.code,json.loads(e.read())
before=len(rows());s,a=post(payload);assert s==200,(s,a);s,b=post(payload);assert s==200 and a['reference']==b['reference'],(s,b);new=rows()[before:];assert len(new)==1;record=new[0];p=record['byot_plan'];assert set(record['byot_selection']['attractions'])==set(plan['attractions']);assert len(record['notes'])<=4000;assert p==dict(sorted(plan.items())),p;assert record['notification']['status']=='not_applicable' and record['ack']['status']=='not_applicable';assert not list((private/'mail-sink').glob('*'));snapshot=store.read_bytes();mut=payload.copy();mut['byot_plan']=json.dumps(plan|{'days':6});s,x=post(mut);assert s==409,(s,x);assert store.read_bytes()==snapshot
# Read exactly the function used by the existing Desk, not a parallel test store.
code="require "+repr(str(docroot/"booking/lib/booking.php"))+"; echo json_encode(atb_load_inquiries());"
env=os.environ|{'AFGHANTOURS_PRIVATE_DIR':str(private),'AFGHANTOURS_BOOKING_CONFIG':str(private/'booking-config.php')}
read=json.loads(subprocess.check_output([os.environ.get('BYOT_TEST_PHP','php'),'-r',code],env=env));got=next(x for x in read if x['id']==a['reference']);assert got['byot_plan']==p and got['notes']==record['notes'];assert store.read_bytes()==snapshot
# New inquiry attempt must not collapse into the old fingerprint window.
s,c=post(payload|{'submission_key':str(uuid.uuid4())});assert s==200 and c['reference']!=a['reference'] and len(rows())==before+2
proof={'same_key_post_count':2,'reference':a['reference'],'original_records_after_retry':1,'complete_plan_preserved':True,'optional_month_rooms_accepted':True,'quote_only_selection_accepted':True,'changed_payload_same_key_status':409,'new_attempt_new_reference':True,'existing_desk_reader':'atb_load_inquiries: same intact record','authenticated_desk_open_and_draft_save':'UNVERIFIED: actual entry requires isolated MySQL/InnoDB and existing staff/MFA; no pilot substitution','mail_sent':False,'original_inquiry_unchanged_by_read_and_conflict':True}
(Path(os.environ.get('BYOT_TEST_EVIDENCE','/tmp'))/'intake-tests.json').write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof,indent=2))
