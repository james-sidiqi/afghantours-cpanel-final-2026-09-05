"""Read-only manifest preflight/verification for a downloaded staging snapshot."""
import argparse,hashlib,json
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('root');p.add_argument('manifest');p.add_argument('--phase',choices=['before','after','rollback'],required=True);a=p.parse_args();root=Path(a.root).resolve();m=json.loads(Path(a.manifest).read_text());failures=[]
for row in m['files']:
 f=(root/row['path']).resolve()
 if not f.is_relative_to(root):raise SystemExit('Unsafe manifest path')
 actual=hashlib.sha256(f.read_bytes()).hexdigest() if f.is_file() else None
 expected=row['after'] if a.phase=='after' else row['before']
 if a.phase=='before':valid=actual in {expected,row['after']}
 elif a.phase=='rollback' and expected is None:valid=actual in {None,row['after']}
 else:valid=actual==expected
 if not valid:failures.append(row['path'])
if a.phase=='rollback':
 for row in m.get('rollback_support_files',[]):
  f=root/row['path']
  if not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest()!=row['sha256']:failures.append(row['path'])
print(json.dumps({'phase':a.phase,'checked':len(m['files']),'mismatches':failures},indent=2))
raise SystemExit(bool(failures))
