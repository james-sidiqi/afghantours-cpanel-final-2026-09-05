#!/usr/bin/env python3
"""Developer-side package builder; no hosting installer or private rates."""
from pathlib import Path
import argparse,hashlib,json,re,subprocess,zipfile
ap=argparse.ArgumentParser();ap.add_argument('--out',required=True);ap.add_argument('--baseline-dist',required=True);a=ap.parse_args();root=Path(__file__).resolve().parents[1];out=Path(a.out);out.mkdir(parents=True,exist_ok=True);base=Path(a.baseline_dist);baseline='410060a61283f698b62af9b030bf5708281a6b01';sha=lambda b:hashlib.sha256(b).hexdigest();payload={};items=[]
def add(name,data,before=None,kind='change',allow_missing=False):
 assert name not in payload;assert '..' not in Path(name).parts;payload[name]=data;items.append({'path':name,'kind':kind,'before_sha256':sha(before) if before is not None else None,'after_sha256':sha(data),'bytes':len(data),'allow_missing_before':allow_missing})
def old(path):
 p=subprocess.run(['git','show',baseline+':'+path],cwd=root,capture_output=True);return p.stdout if p.returncode==0 else None
html=(root/'dist/custom-requests/index.html').read_bytes();add('public/custom-requests/index.html',html,(base/'custom-requests/index.html').read_bytes())
assets=set(re.findall(r'(?:src|href)="(/_astro/[^"?#]+)',html.decode()));todo=[x.lstrip('/') for x in assets];done=set()
while todo:
 n=todo.pop()
 if n in done:continue
 done.add(n);p=root/'dist'/n;assert p.is_file(),n;data=p.read_bytes();b=base/n;add('public/'+n,data,b.read_bytes() if b.exists() else None,'hashed asset',True)
 if p.suffix in ['.css','.js']:
  for part in re.findall(r'["\'](\./[^"\']+\.(?:js|css))["\']',data.decode()):todo.append(str(Path(n).parent/part[2:]))
for n in ['tour-inquiry.php','booking/lib/inquiry-mail.php','booking/lib/byot-plan.php','byot-estimate/index.php']:add('public/'+n,(root/'public'/n).read_bytes(),old('public/'+n),'PHP intake/guard')
add('public/data/byot-options.json',(root/'dist/data/byot-options.json').read_bytes(),None,'public catalog metadata')
catalog=json.loads((root/'dist/data/byot-options.json').read_text());photos=sorted({x['image'].lstrip('/') for k in ['attractions','activities','experiences'] for x in catalog[k].values()})
for n in photos:
 assert n.startswith('assets/images/') and '/placeholders/' not in n;nfile=root/'public'/n;data=nfile.read_bytes();assert old('public/'+n)==data,'Original asset unexpectedly changed: '+n;add('public/'+n,data,data,'existing approved photograph',True)
add('private/byot/byot-costing.php',(root/'server/byot-costing.php').read_bytes(),None,'generic internal library; outside every webroot')
for n,b in payload.items():
 assert not any(x.startswith('.') for x in Path(n).parts)
 assert not re.search(r'(?i)(?:^|/)(?:manage|sessions?|backups?|afghantours-private)/|\.(?:sqlite|db|jsonl|env|log|sql)$',n),n
 if n.endswith(('.php','.js','.css','.html','.json')):assert not re.search(rb'gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]+|-----BEGIN .*PRIVATE KEY-----|\$2[aby]\$\d{2}\$[A-Za-z0-9./]{53}',b),n
manifest={'baseline_source_commit':baseline,'release_source_commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=root,text=True).strip(),'scope':'Build My Tour follow-up only. Owner review required; no deployment, no public prices, no builder email, no store/config/session/DB/MFA files.','files':sorted(items,key=lambda x:x['path']),'dependency':{'public/booking/lib/booking.php':sha(old('public/booking/lib/booking.php'))},'private_values_included':False,'hosted_baseline_verified':False,'desk_authenticated_open_and_separate_draft_save':'UNVERIFIED; requires isolated actual SQL Desk and existing authentication/MFA.','new_database_or_schema':False}
name='AfghanTours-BYOT-Photo-Picks-REVIEW.zip';target=out/name
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
 for n,b in sorted(payload.items()):
  i=zipfile.ZipInfo(n,date_time=(2026,12,16,0,0,0));i.compress_type=zipfile.ZIP_DEFLATED;i.external_attr=0o100644<<16;z.writestr(i,b)
with zipfile.ZipFile(target) as z:assert z.testzip() is None and all(sha(z.read(n))==sha(b) for n,b in payload.items())
manifest['archive']={'name':name,'sha256':sha(target.read_bytes()),'bytes':target.stat().st_size};(out/'MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n');(out/'SHA256SUMS.txt').write_text(manifest['archive']['sha256']+'  '+name+'\n');(out/'CHANGED-FILES.txt').write_text('\n'.join(sorted(payload))+'\n');print(json.dumps({'payload_files':len(payload),'photo_files':len(photos),'archive':manifest['archive']},indent=2))
