#!/usr/bin/env python3
"""Render an original AfghanTours border reference illustration.

Inputs are the reviewed location catalog and site-owned provincial display
geometry (geoBoundaries, CC BY 4.0), not an external news infographic. The map
intentionally omits unpublished or unverified crossings and all live access
claims. No third-party photograph is embedded.
"""
from pathlib import Path
import json
import math
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/assets/images/border-crossings/afghantours-border-reference-map.webp"
NAMES = {
    "TRKB": ("Pakistan", "Nangarhar"),
    "SPBB": ("Pakistan", "Kandahar"),
    "ISQB": ("Iran", "Herat"),
    "TGRB": ("Turkmenistan", "Herat"),
    "AQNB": ("Turkmenistan", "Faryab"),
    "HRTB": ("Uzbekistan", "Balkh"),
    "SKBB": ("Tajikistan", "Kunduz"),
    "ISKB": ("Tajikistan", "Badakhshan"),
}
catalog_file = ROOT / "public/maplibre-explorer/catalog.js"
raw = catalog_file.read_text(encoding="utf-8")
catalog = json.loads(raw[raw.index("=")+1:].strip().removesuffix(";"))
points = {p["id"]: p for p in catalog["points"] if p["kind"] == "border"}
assert set(points) == set(NAMES), "Reviewed crossing set changed; update map labels deliberately."
features = json.loads((ROOT / "public/maplibre-explorer/shapes/afghantours-provinces.geojson").read_text())["features"]
assert len(features) == 34
for point in points.values():
    assert point.get("referenceOnly") and point.get("url", "").startswith("/border-crossings/")
    assert len(point["coords"]) == 2 and all(math.isfinite(v) for v in point["coords"])

W, H = 2000, 1280
FOREST = "#183b31"
DEEP = "#112b24"
PAPER = "#fbf6ed"
MAPFIELD = "#f2ecdf"
MAPFILL = "#dbe6d7"
SEAM = "#a1b2a1"
GOLD = "#e2b65e"
MUTED = "#50675a"
BORDER = "#d8cdb8"
INK = "#1e392e"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SERIF_B = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"

def font(size, kind="sans"):
    return ImageFont.truetype({"sans": SANS, "bold": SANS_B, "serif": SERIF_B}[kind], size)

im = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(im)
def text(x, y, value, size, fill=INK, kind="sans", anchor="la"):
    d.text((x, y), value, fill=fill, font=font(size,kind), anchor=anchor)

# Header: official owner-supplied camel-and-vehicle logo from the site's assets.
d.rectangle((0,0,W,160), fill=DEEP)
d.rectangle((0,155,W,162), fill=GOLD)
logo = Image.open(ROOT / "public/assets/images/logo/header-logo.webp").convert("RGBA")
logo.thumbnail((148,120), Image.Resampling.LANCZOS)
im.paste(logo, (62, 19+(120-logo.height)//2), logo)
text(220, 38, "AfghanTours.com", 44, PAPER, "serif")
text(222, 95, "Come for the history, stay for the hospitality.", 22, "#e7e5d9")
text(1936, 48, "OVERLAND ARRIVAL", 27, GOLD, "bold", "ra")
text(1936, 98, "Eight catalogued reference points", 24, PAPER, "sans", "ra")

text(64, 195, "Afghanistan’s land border crossings", 54, FOREST, "serif")
text(67, 270, "Geographic planning references for Afghanistan and its neighboring countries.", 27, MUTED)
# Map and numbered legend share the same geographic source.
d.rounded_rectangle((60,326,1367,1131), radius=28, fill=MAPFIELD, outline=BORDER, width=2)
d.rounded_rectangle((1394,326,1940,1131), radius=28, fill="#fffdf7", outline=BORDER, width=2)
# Equirectangular display projection, centered on Afghanistan. A map reference,
# not a navigation chart; no routes or unreviewed border coordinates.
def project(coord):
    lon, lat = coord
    return (730+(lon-67.73)*math.cos(math.radians(34))*78.5, 710-(lat-33.925)*78.5)

def polygons(geometry):
    t,c = geometry["type"],geometry["coordinates"]
    return [c] if t=="Polygon" else c if t=="MultiPolygon" else []

# Draw union mask to ensure the national silhouette and province seams agree.
mask = Image.new("L", (W,H), 0)
md = ImageDraw.Draw(mask)
rings = []
for f in features:
    for poly in polygons(f["geometry"]):
        outer = [project(p) for p in poly[0]]
        md.polygon(outer, fill=255)
        rings.append(outer)
        for hole in poly[1:]:
            sub = [project(p) for p in hole]
            md.polygon(sub, fill=0)
            rings.append(sub)
outline = mask.filter(ImageFilter.MaxFilter(9))
im.paste(FOREST, (0,0,W,H), outline)
im.paste(MAPFILL, (0,0,W,H), mask)
# Province strokes clip to the same silhouette. Country outline is maintained
# by the shared mask even where generalized province polygons meet.
seams = Image.new("RGB", (W,H), MAPFILL)
sd = ImageDraw.Draw(seams)
for ring in rings:
    sd.line(ring, fill=SEAM, width=2, joint="curve")
im.paste(seams, (0,0), mask)
d = ImageDraw.Draw(im)

# Neighbor country names are orientation labels, not their territorial outlines.
for name,x,y,size in [
    ("TURKMENISTAN",175,407,24),
    ("UZBEKISTAN",680,363,22),
    ("TAJIKISTAN",1120,371,25),
    ("CHINA",1226,512,22),
    ("IRAN",147,781,29),
    ("PAKISTAN",1102,901,27),
]:
    text(x,y,name,size,MUTED,"bold","mm")
text(681,768,"AFGHANISTAN",37,FOREST,"bold","mm")
text(681,810,"34 provinces · geographic outline",19,MUTED,"sans","mm")

kabul = catalog["hubs"]["KBLC"]["place"]["coords"]
x,y = project(kabul)
d.ellipse((x-6,y-6,x+6,y+6), fill=FOREST, outline=PAPER, width=2)
text(x-15,y-18,"Kabul",25,FOREST,"bold","rd")

# Gold circles are identical in the map and key. No colors encode access status.
def marker(x,y,n,r=22):
    d.ellipse((x-r-3,y-r-3,x+r+3,y+r+3), fill="#fffdf7")
    d.ellipse((x-r,y-r,x+r,y+r), fill=GOLD, outline=FOREST, width=3)
    text(x,y+1,str(n),26 if r>=22 else 24,FOREST,"bold","mm")
for n,code in enumerate(NAMES,1):
    x,y = project(points[code]["coords"])
    marker(x,y,n)
# North indicator does not make the map a navigation chart.
nx,ny=1286,1029
text(nx,ny-44,"N",25,FOREST,"bold","mm")
d.polygon([(nx,ny-22),(nx-13,ny+16),(nx,ny+8),(nx+13,ny+16)], fill=FOREST)
d.line([(nx,ny+8),(nx,ny+35)],fill=FOREST,width=3)

text(1435,353,"CROSSING KEY",27,FOREST,"bold")
text(1437,390,"Location references only",22,MUTED)
row_y=447
for n,(code,(country,province)) in enumerate(NAMES.items(),1):
    p=points[code]
    marker(1459,row_y+16,n,20)
    label=p["name"]
    text(1500,row_y-7,label,28 if len(label)<21 else 26,INK,"bold")
    text(1501,row_y+33,f"{country} · {province}",22,MUTED)
    if n<8:d.line((1435,row_y+67,1899,row_y+67), fill="#e9dfce",width=1)
    row_y+=82
# Prominent access caveat and source attribution; no obsolete news assertions.
d.rounded_rectangle((60,1160,1940,1250),radius=18,fill=FOREST)
text(86,1173,"REFERENCE ONLY",22,GOLD,"bold")
text(86,1207,"Confirm current crossing access and entry requirements before travel.",25,PAPER)
text(1916,1178,"Boundary data: geoBoundaries (CC BY 4.0), styled and generalized",18,PAPER,"sans","ra")
text(1916,1209,"Locations: AfghanTours reviewed catalog  ·  Illustration only",18,"#e5e2d5","sans","ra")
OUT.parent.mkdir(parents=True,exist_ok=True)
im.save(OUT, "WEBP", quality=92, method=6)
print(f"Generated {OUT.relative_to(ROOT)} ({W}×{H}, {OUT.stat().st_size:,} bytes)")
