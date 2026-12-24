"""Convert the local Mohanur OSM extract to compact map data without edit metadata."""
import json
import sys
from defusedxml import ElementTree as ET
from math import cos, radians
from pathlib import Path
from collections import Counter

root = ET.parse(Path(sys.argv[1]).expanduser(), forbid_dtd=True).getroot()
origin = [78.1387557, 11.0607317]
nodes = {n.get('id'): n for n in root.findall('node')}


def project(n):
    return [round((float(n.get('lon')) - origin[0]) * 111320 * cos(radians(origin[1])), 2),
            round((origin[1] - float(n.get('lat'))) * 110615, 2)]


def tags(item):
    return {t.get('k'): t.get('v') for t in item.findall('tag')}


places = []
ways = []
for key, n in nodes.items():
    t = tags(n)
    name = t.get('name') or t.get('name:en')
    if t.get('railway') == 'station':
        name = 'Mohanur Railway Station'
    if name and name != 'My Land':
        places.append(dict(id=key, name=name, point=project(n), kind=t.get('amenity', 'place')))

for w in root.findall('way'):
    t = tags(w)
    points = [project(nodes[ref.get('ref')]) for ref in w.findall('nd')]
    if 'highway' in t:
        kind = 'road'
    elif t.get('railway') == 'rail':
        kind = 'rail'
    elif 'building' in t:
        kind = 'building'
    elif 'landuse' in t:
        kind = t['landuse']
    elif t.get('amenity') in ('college', 'school'):
        kind = t['amenity']
    else:
        continue
    ways.append(dict(id=w.get('id'), kind=kind, road=t.get('highway',''),
                     ref=t.get('ref',''), points=points))
    if kind in ('building', 'school', 'college') and 'name' in t:
        center = [round(sum(axis)/len(axis), 2) for axis in zip(*points[:-1])]
        places.append(dict(id=w.get('id'), name=t['name'], point=center, kind=kind))

assert any(p['id'] == '7463031549' and p['point'] == [0, 0] for p in places)
data = dict(origin=origin, credit='© OpenStreetMap contributors, ODbL 1.0', ways=ways, places=places)
out = Path(__file__).resolve().parents[1] / 'src/map/mohanur.json'
out.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
print(Counter(w['kind'] for w in ways), len(places), 'places')
