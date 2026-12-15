"""Local, protected-path-safe delta/rollback kit. Does not contact any server."""
import argparse,hashlib,json,zipfile,importlib.util,subprocess
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--before',required=True);p.add_argument('--after',default='dist');p.add_argument('--out',required=True);p.add_argument('--commit',required=True);a=p.parse_args()
spec=importlib.util.spec_from_file_location('release_package',Path(__file__).parent/'release/package.py');policy=importlib.util.module_from_spec(spec);spec.loader.exec_module(policy)
before=Path(a.before);after=Path(a.after);out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def eligible(n):return policy.allowed(n) and n not in {'robots.txt','version.json'}
baseline_files={n.removeprefix('dist/') for n in subprocess.check_output(['git','ls-tree','-r','--name-only','de515822','--','dist'],text=True).splitlines()}
changes=[]
for f in sorted(after.rglob('*')):
 if not f.is_file():continue
 n=f.relative_to(after).as_posix()
 if not eligible(n):continue
 old=before/n
 if n not in baseline_files or not old.exists() or sha(f)!=sha(old):changes.append({'path':n,'before':sha(old) if n in baseline_files and old.exists() else None,'after':sha(f)})
rollback_support=[{'path':n,'sha256':sha(before/n)} for n in sorted(baseline_files) if eligible(n) and not (after/n).exists() and (before/n).is_file()]
for name,root,key in [('candidate.zip',after,'after'),('rollback.zip',before,'before')]:
 with zipfile.ZipFile(out/name,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for row in changes:
   if row[key] is None:continue
   entry=zipfile.ZipInfo(row['path'],(2026,12,15,0,0,0));entry.external_attr=0o100644<<16;entry.compress_type=zipfile.ZIP_DEFLATED
   z.writestr(entry,(root/row['path']).read_bytes())
  if key=='before':
   for row in rollback_support:
    entry=zipfile.ZipInfo(row['path'],(2026,12,15,0,0,0));entry.external_attr=0o100644<<16;entry.compress_type=zipfile.ZIP_DEFLATED
    z.writestr(entry,(before/row['path']).read_bytes())
 with zipfile.ZipFile(out/name) as z:
  assert z.testzip() is None
  for row in changes:
   if row[key]:assert hashlib.sha256(z.read(row['path'])).hexdigest()==row[key]
  if key=='before':
   for row in rollback_support:assert hashlib.sha256(z.read(row['path'])).hexdigest()==row['sha256']
manifest={'baseline':'de5158222a758ede535f9c4f29349421ec080edf','candidate_source_commit':a.commit,'scope':'Draft partial static delta. NOT approved for staging. No deletions.','excluded':'dotfiles, PHP, booking/manage/payments/private, robots.txt, version.json, credentials and databases','files':changes,'rollback_support_files':rollback_support,'archives':{name:{'sha256':sha(out/name),'bytes':(out/name).stat().st_size}for name in ['candidate.zip','rollback.zip']}}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'changed_files':len(changes),'archives':manifest['archives']},indent=2))
