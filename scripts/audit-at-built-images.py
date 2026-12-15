import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse,unquote
root=Path('dist');missing=set();refs=set()
class Images(HTMLParser):
 def handle_starttag(self,tag,attributes):
  a=dict(attributes);urls=[]
  if tag in {'img','source'}:
   if a.get('src'):urls.append(a['src'])
   if a.get('srcset'):urls.extend(x.strip().split()[0] for x in a['srcset'].split(',') if x.strip())
  for url in urls:
   u=urlparse(url)
   if u.scheme in {'data','blob'} or u.netloc and u.netloc!='afghantours.com':continue
   if not u.path.startswith('/') or not u.path.lower().endswith(('.png','.webp','.jpg','.jpeg','.svg','.avif','.gif')):continue
   ref=unquote(u.path);refs.add(ref)
   if not (root/ref.lstrip('/')).is_file():missing.add(ref)
for file in root.rglob('*.html'):Images().feed(file.read_text())
report={'unique_built_image_urls':len(refs),'missing_count':len(missing),'missing':sorted(missing)}
Path('docs/at-punch-list/built-image-audit.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
raise SystemExit(bool(missing))
