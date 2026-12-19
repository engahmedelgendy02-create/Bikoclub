from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json,struct,subprocess
root=Path('public')
class Links(HTMLParser):
    def __init__(self):super().__init__();self.ids=[];self.links=[]
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if a.get('id'):self.ids.append(a['id'])
        self.links.extend(a[k] for k in ('src','href') if a.get(k,'').startswith('/'))
for name in ('club.html','club-biko.html','club-stories.html','club-play.html','club-watch.html','club-shop.html','club-owner-console.html','club-feedback.html','club-feedback-inbox.html','club-quests.html','club-family.html'):
    h=Links();h.feed((root/name).read_text())
    assert len(h.ids)==len(set(h.ids)),(name,Counter(h.ids).most_common(3))
    for url in h.links:
        asset=urlsplit(url).path
        if '.' in asset: assert (root/asset.lstrip('/')).is_file(),(name,url)
    print(name,len(h.ids),'unique ids + valid local asset targets')
lib=root/'club-media'
tracks=json.loads((lib/'club-levels.json').read_text())
vis=json.loads((lib/'club-visemes.json').read_text())
assert len(tracks)>=28 and len(vis)==16 and all(len(x)>4 for x in vis.values())
assert len(list((root/'club-stories-media').glob('**/*.webp')))>=20
assert (lib/'club-brand-intro-official.mp4').stat().st_size>10000
assert all((lib/f'biko-move-{x}.mp4').stat().st_size>10000 for x in ['wave','bow','look','cheer','ready'])
for lang in ('ar','en'):
    f=lib/f'room-story-intro-{lang}.mp4'
    types=subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name','-of','csv=p=0',str(f)],text=True)
    assert 'h264' in types and 'aac' in types
b=(root/'biko/story-room-v1.glb').read_bytes()
n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n])
assert b[:4]==b'glTF' and len(b)<5*1024**2 and len(j['animations'])==1 and len(j['meshes'][0]['primitives'][0]['targets'])==16
print('Verified dual-language fallback, speech/viseme maps, story media and mobile rig')
