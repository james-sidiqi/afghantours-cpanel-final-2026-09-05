#!/usr/bin/env python3
"""One-time migration from the reviewed gallery audit into dedicated gallery folders.
All original paths remain intact, including the hero, card and thumbnail images.
"""
import csv,pathlib,collections,shutil,hashlib
from PIL import Image, ImageOps
root=pathlib.Path(__file__).resolve().parents[1];public=root/'public';cat=root/'data/attractions_master.csv'
rows=list(csv.DictReader(cat.open(encoding='utf-8-sig')))
audit=list(csv.DictReader((root/'data/attraction-gallery-audit.csv').open()))
groups=collections.defaultdict(list)
for a in audit:
 if a['decision'] in ('display','reserve'):groups[a['slug']].append(a)
mapping=[];count=0
for row in rows:
 slug=row['slug'];folder=row['gallery_folder'].rstrip('/')
 if not folder:continue
 if not folder.endswith('/gallery'):folder+='/gallery'
 dest=public/folder.lstrip('/');dest.mkdir(parents=True,exist_ok=True)
 files=groups[slug]
 for i,a in enumerate(files,1):
  src=public/a['image'].lstrip('/');target=dest/f'gallery-{i:02d}.webp'
  with Image.open(src) as im:
   source_format=im.format
   if source_format=='WEBP':
    if target.exists():assert target.read_bytes()==src.read_bytes(),target
    else:shutil.copy2(src,target)
   else:
    import io
    buf=io.BytesIO()
    ImageOps.exif_transpose(im).convert('RGB').save(buf,'WEBP',quality=92,method=4)
    converted=buf.getvalue()
    if target.exists():assert target.read_bytes()==converted,target
    else:target.write_bytes(converted)
    print('Converted mislabeled',source_format,src.name,'in',slug)
  with Image.open(target) as im:assert im.format=='WEBP',target
  mapping.append([slug,a['image'],'/'+target.relative_to(public).as_posix(),hashlib.sha256(target.read_bytes()).hexdigest(),source_format])
  count+=1
 assert {p.name for p in dest.iterdir() if p.is_file()}=={f'gallery-{i:02d}.webp' for i in range(1,len(files)+1)},dest
 row['gallery_folder']=folder+'/'
with cat.open('w',newline='',encoding='utf-8') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n');w.writeheader();w.writerows(rows)
with (root/'data/attraction-gallery-migration.csv').open('w',newline='') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['slug','original_path','gallery_path','sha256','source_format']);w.writerows(mapping)
print('Dedicated galleries:',sum(bool(r['gallery_folder']) for r in rows),'WebP files:',count)
