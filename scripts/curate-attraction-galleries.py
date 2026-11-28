#!/usr/bin/env python3
"""Build an explicit gallery manifest. Originals are never removed.
Requires Pillow; run from the repo root when updating attraction photos.
Only exact and very close same-aspect photos are grouped automatically.
"""
import csv, json, hashlib, itertools, re, pathlib, math, collections
from PIL import Image, ImageOps
root=pathlib.Path(__file__).resolve().parents[1]
public=root/'public'
allowed={'.webp','.jpg','.jpeg','.png','.avif'}
def url(p):return '/'+p.relative_to(public).as_posix()
def role(p):return bool(re.match(r'^(thumb(?:nail)?|card|placeholder)(?:[._-]|$)',p.name,re.I))
def priority(p):
 n=p.name.lower()
 return (0 if 'overview' in n else 1 if 'gallery' in n else 2,tuple(int(x) if x.isdigit() else x for x in re.split(r'(\d+)',n)))
def inspect(p):
 with Image.open(p) as raw:
  im=ImageOps.exif_transpose(raw).convert('RGB');w,h=im.size
  gray=list(im.convert('L').resize((17,16),Image.Resampling.LANCZOS).getdata())
  dh=tuple(gray[y*17+x]>gray[y*17+x+1] for y in range(16) for x in range(16))
  rgb=tuple(im.resize((48,48),Image.Resampling.LANCZOS).getdata())
 return {'path':p,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'w':w,'h':h,'dh':dh,'rgb':rgb}
def duplicate(a,b):
 if a['sha256']==b['sha256']:return 'identical_bytes'
 if abs(math.log((a['w']/a['h'])/(b['w']/b['h'])))>.035:return None
 h=sum(x!=y for x,y in zip(a['dh'],b['dh']))
 if h>12:return None
 err=sum(abs(i-j) for u,v in zip(a['rgb'],b['rgb']) for i,j in zip(u,v))/(48*48*3)
 return 'same_photo_resized' if err<=7 else None
manifest={};audit=[];errors=[]
for r in csv.DictReader((root/'data/attractions_master.csv').open(encoding='utf-8-sig')):
 slug=r['slug'];folder=public/r['gallery_folder'].lstrip('/') if r['gallery_folder'] else public/'assets/images/attractions'/slug
 hero=public/r['hero_image'].lstrip('/') if r['hero_image'] else None
 files=sorted([p for p in folder.iterdir() if p.is_file() and p.suffix.lower() in allowed],key=priority) if folder.is_dir() else []
 if not files:continue
 good=[]
 for p in files:
  if role(p):
   audit.append([slug,url(p),'excluded','thumbnail_or_card_role','']);continue
  try:good.append(inspect(p))
  except Exception as e:errors.append([slug,str(p),str(e)])
 hero_info=None
 if hero and hero.is_file():
  try:hero_info=inspect(hero)
  except Exception as e:errors.append([slug,str(hero),str(e)])
 candidates=[]
 for x in good:
  p=x['path']; reason=duplicate(x,hero_info) if hero_info else None
  if p==hero or reason:
   audit.append([slug,url(p),'excluded','hero_already_displayed' if p==hero else 'duplicate_of_hero',url(hero)]);continue
  candidates.append(x)
 # Greedy largest-first; every exclusion must directly match its retained photograph.
 accepted=[]
 for x in sorted(candidates,key=lambda x:(-x['w']*x['h'],priority(x['path']))):
  match=next(((a,duplicate(x,a)) for a in accepted if duplicate(x,a)),None)
  if match:
   a,reason=match;audit.append([slug,url(x['path']),'excluded',reason,url(a['path'])])
  else:accepted.append(x)
 accepted.sort(key=lambda x:priority(x['path']))
 selected=accepted[:8]
 manifest[slug]=[url(x['path']) for x in selected]
 for x in accepted:
  audit.append([slug,url(x['path']),'display' if x in selected else 'reserve','unique_photo' if x in selected else 'gallery_limit',''])
assert manifest['baburs-gardens']==['/assets/images/attractions/baburs-gardens/gallery-01.webp','/assets/images/attractions/baburs-gardens/gallery-02.webp','/assets/images/attractions/baburs-gardens/gallery-03.webp','/assets/images/attractions/baburs-gardens/gallery-04.webp'],manifest['baburs-gardens']
if errors:raise SystemExit(str(errors))
(root/'data/attraction-gallery-manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
with (root/'data/attraction-gallery-audit.csv').open('w',newline='',encoding='utf-8') as f:
 w=csv.writer(f,lineterminator='\n');w.writerow(['slug','image','decision','reason','retained_image']);w.writerows(audit)
print('Catalog galleries',len(manifest),'images audited',len(audit),'display images',sum(map(len,manifest.values())))
print('Decisions',dict(collections.Counter(x[3] for x in audit)))
print('Babur:',manifest['baburs-gardens'])
