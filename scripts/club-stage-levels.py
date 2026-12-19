from pathlib import Path
from subprocess import check_output
from array import array
from math import sqrt
import json
p=Path('public/club-media')
tracks={}
for f in sorted(p.glob('biko-*.mp3')):
    samples=array('h',check_output(['ffmpeg','-loglevel','error','-i',str(f),'-ar','8000','-ac','1','-f','s16le','-']))
    values=[sqrt(sum(float(x)*x for x in samples[i:i+200])/min(200,len(samples)-i)) for i in range(0,len(samples),200)]
    voiced=[x for x in values if x>130]
    level=max(390,sorted(voiced)[int(.86*(len(voiced)-1))] if voiced else 390)
    tracks[f.stem]=''.join(format(round(15*max(0,min(1,(n/level-.04)/.96))**.66),'x') for n in values)
assert len(tracks)>=12,len(tracks)
(p/'club-levels.json').write_text(json.dumps(tracks,separators=(',',':')))
