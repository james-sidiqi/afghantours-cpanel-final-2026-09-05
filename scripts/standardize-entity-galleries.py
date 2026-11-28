#!/usr/bin/env python3
"""Conservative gallery migration. Preserve all legacy URLs; never scan across entities.
Existing nonstandard gallery directories are reported, not overwritten.
"""
import pathlib,re,csv,hashlib,math,shutil,collections
from PIL import Image,ImageOps
R=pathlib.Path(__file__).resolve().parents[1];P=R/'public';B=P/'assets/images'
cats=['provinces','hubs','regions','experiences','food','hotels','featured-tours','custom-tours','tours','transport']
extensions={'.webp','.jpg','.jpeg','.png','.avif'}
reject_text=(R/'src/data/rejectedImages.ts').read_text()
blocked=set(re.findall(r"'(/assets/images/[^']+)'",reject_text))
for md in (R/'src/content').rglob('*.md'):
 text=md.read_text()
 for match in re.finditer(r'^gallery_exclude:\s*\n((?:[ \t]+-[^\n]*\n?)+)',text,re.M):
  blocked.update(re.findall(r'/assets/images/[^\s\x22\x27]+',match.group(1)))
def url(p):return '/'+p.relative_to(P).as_posix()
def excluded(p):return any(url(p)==x or (x.endswith('/') and url(p).startswith(x)) for x in blocked)
def inspect(p):
 with Image.open(p) as raw:
  im=ImageOps.exif_transpose(raw).convert('RGB');w,h=im.size
  g=list(im.convert('L').resize((17,16)).getdata());dh=tuple(g[y*17+x]>g[y*17+x+1] for y in range(16) for x in range(16))
  rgb=im.resize((48,48)).tobytes()
  return (p,w,h,dh,rgb,hashlib.sha256(p.read_bytes()).digest())
def same(a,b):
 if a[5]==b[5]:return True
 if abs(math.log((a[1]/a[2])/(b[1]/b[2])))>.035:return False
 return sum(x!=y for x,y in zip(a[3],b[3]))<=12 and sum(abs(x-y) for x,y in zip(a[4],b[4]))/len(a[4])<=7
rows=[];skips=[];summary=collections.Counter()
for cat in cats:
 for d in sorted((B/cat).rglob('*')):
  if not d.is_dir() or any(x in ('gallery','sizes','crops','thumbs') for x in d.relative_to(B).parts):continue
  # Preserve semantic room and activity subfolders as separate entities.
  files=[p for p in d.iterdir() if p.is_file() and p.suffix.lower() in extensions]
  if not files:continue
  if (d/'gallery').exists():
   skips.append([cat,url(d),'existing gallery requires reference-preserving review']);continue
  # Only known entity-level photos; don't promote arbitrary page assets.
  candidates=[p for p in files if re.match(r'^(gallery[-_]?|overview[._-]|[0-9]{1,3}\.|hotel-exterior|hotel-pool)',p.name,re.I)]
  if not candidates:continue
  if any(url(d)+'/'==x for x in blocked):
   skips.append([cat,url(d),'owner rejected folder']);continue
  try:
   reference=[inspect(p) for p in files if re.match(r'^(hero|thumb(?:nail)?|card)[._-]',p.name,re.I) or excluded(p)]
   # Also exclude rejected photos under other names in same entity directory.
   reference.extend(inspect(P/x.lstrip('/')) for x in blocked if not x.endswith('/') and (P/x.lstrip('/')).is_file() and (P/x.lstrip('/')).is_relative_to(d) and (P/x.lstrip('/')).parent!=d)
   items=[inspect(p) for p in candidates if not excluded(p)]
   chosen=[]
   for a in sorted(items,key=lambda x:(-x[1]*x[2],x[0].name)):
    if not any(same(a,b) for b in reference+chosen):chosen.append(a)
   chosen.sort(key=lambda a:a[0].name)
   if not chosen:continue
   dest=d/'gallery';dest.mkdir()
   for i,a in enumerate(chosen,1):
    p=a[0];out=dest/f'gallery-{i:02d}.webp'
    with Image.open(p) as im:
     fmt=im.format
     if fmt=='WEBP':shutil.copy2(p,out)
     else:ImageOps.exif_transpose(im).convert('RGB').save(out,'WEBP',quality=92,method=4)
    with Image.open(out) as im:assert im.format=='WEBP'
    rows.append([cat,url(d),url(p),url(out),fmt]);summary[cat]+=1
  except Exception as e:skips.append([cat,url(d),str(e)])
with (R/'data/entity-gallery-migration.csv').open('w',newline='') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['category','entity_folder','original_path','gallery_path','original_format']);w.writerows(rows)
with (R/'data/entity-gallery-exceptions.csv').open('w',newline='') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['category','folder','reason']);w.writerows(skips)
print('Migrated',len(rows),'photos in',len(set(r[1] for r in rows)),'folders',dict(summary),'exceptions',len(skips))
