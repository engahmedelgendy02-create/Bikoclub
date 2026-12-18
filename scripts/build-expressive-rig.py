"""Rebuild articulation on Biko's original mesh without replacing its design.
The base positions, UV islands, index topology and material are retained.
Add sparse, localized morphs and reweight head/neck away from shoulder bones.
"""
from pathlib import Path
import struct,json,numpy as np
ROOT=Path(__file__).resolve().parents[1]/"public"/"biko"
source=ROOT/"protected-face-mobile-v13.glb"
target=ROOT/"expressive-rig-v14.glb"
with source.open("rb") as f:
 magic,ver,total=struct.unpack("<III",f.read(12)); n,t=struct.unpack("<II",f.read(8)); doc=json.loads(f.read(n)); n,t=struct.unpack("<II",f.read(8)); buf=bytearray(f.read(n))
p=doc["meshes"][0]["primitives"][0]
types={5126:np.dtype("<f4"),5123:np.dtype("<u2"),5125:np.dtype("<u4"),5121:np.dtype("u1")}
def view(i):
 a=doc["accessors"][i];v=doc["bufferViews"][a["bufferView"]]; c={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[a["type"]]; d=types[a["componentType"]]; return np.ndarray((a["count"],c),dtype=d,buffer=buf,offset=v.get("byteOffset",0)+a.get("byteOffset",0),strides=(v.get("byteStride",d.itemsize*c),d.itemsize))
pos=view(p["attributes"]["POSITION"]).copy(); x,y,z=pos.T
N=len(pos); names=[doc["nodes"][i]["name"] for i in doc["skins"][0]["joints"]]
def smooth(a,b,v):
 t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def band(center,inner,outer,q):return 1-smooth(inner,outer,np.abs(q-center))
# Lock the head and mask to the same skeleton; blend at the neck, not the face.
ids=view(p["attributes"]["JOINTS_0"]);weights=view(p["attributes"]["WEIGHTS_0"])
head=names.index("Head");body=names.index("Body")
head_zone=np.maximum(smooth(.97,1.06,y),smooth(.89,1.03,y)*band(0,.42,.67,x))
head_zone*=smooth(.78,.90,y)
for i in np.where(head_zone>.0001)[0]:
    w={int(k):float(v)*(1-float(head_zone[i])) for k,v in zip(ids[i],weights[i]) if v>.000001}
    w[head]=w.get(head,0)+float(head_zone[i])
    row=sorted(w.items(),key=lambda a:a[1],reverse=True)[:4]
    total=sum(a[1] for a in row); row+= [(0,0)]*(4-len(row))
    ids[i]=[a[0] for a in row];weights[i]=[a[1]/total for a in row]
del ids,weights
def append_view(data):
    while len(buf)%4:buf.append(0)
    off=len(buf);buf.extend(data)
    idx=len(doc["bufferViews"]);doc["bufferViews"].append({"buffer":0,"byteOffset":off,"byteLength":len(data)})
    return idx
def morph(name,delta):
    delta=np.asarray(delta,dtype="<f4")
    sel=np.flatnonzero(np.linalg.norm(delta,axis=1)>0.00003)
    if not len(sel):raise ValueError(name)
    ix=sel.astype("<u2"); vals=delta[sel].astype("<f4")
    iv=append_view(ix.tobytes());vv=append_view(vals.tobytes())
    a={"componentType":5126,"count":N,"type":"VEC3","min":np.minimum(vals.min(0),0).tolist(),"max":np.maximum(vals.max(0),0).tolist(),"sparse":{"count":len(sel),"indices":{"bufferView":iv,"componentType":5123},"values":{"bufferView":vv}}}
    doc["accessors"].append(a); morphs.append({"POSITION":len(doc["accessors"])-1});labels.append(name)
    print(name,len(sel),"verts",np.round(np.abs(vals).max(0),3))
morphs=[];labels=[]
def delta(dx=0,dy=0,dz=0):return np.column_stack([np.broadcast_to(dx,N),np.broadcast_to(dy,N),np.broadcast_to(dz,N)])
# The eye sockets sit at x ±.27, y 1.382. Animate only the inner eye
# surfaces; the mask border and cheek remain unmoved.
eye_masks=[]
for side,cx in [('L',.265),('R',-.265)]:
    cy=1.382
    r=np.sqrt(((x-cx)/.159)**2+((y-cy)/.155)**2)
    mask=(1-smooth(.70,1.04,r))*smooth(.35,.48,z)
    eye_masks.append(mask)
    # Compress the visible eye to a crescent, anchored at the rim.
    morph("Blink"+side,delta(dy=(cy-y)*.94*mask,dz=-.010*mask))
eyes=np.maximum(*eye_masks)
# Small, localized gaze shifts, not changes to the blue mask.
for name,dx,dy in [('LookLeft',-.022,0),('LookRight',.022,0),('LookUp',0,.018),('LookDown',0,-.018)]:
    morph(name,delta(dx*eyes,dy*eyes,0))
# Actual beak occupies x ±.15 and y 1.075–1.35. The shaded open
# interior collapses towards the lip line, while upper beak stays anchored.
front=smooth(.46,.56,z)
mouth=band(0,.10,.179,x)*band(1.183,.092,.139,y)*front
lower=mouth*(1-smooth(1.205,1.253,y))*smooth(1.025,1.088,y)
upper=mouth*smooth(1.204,1.23,y)*(1-smooth(1.274,1.325,y))
morph("BeakClose",delta(dy=np.maximum(0,1.226-y)*.78*lower - np.maximum(0,y-1.234)*.18*upper,dz=-.006*lower))
morph("BeakOpen",delta(dy=-.055*lower+.012*upper,dz=.015*lower))
morph("BeakRound",delta(dx=-x*.18*mouth,dy=-.024*lower,dz=.015*mouth))
morph("BeakWide",delta(dx=x*.15*mouth,dy=.019*lower,dz=.006*mouth))
# Small expressive cheek lift and top feather motion, only localized regions.
cheek=band(.255,.075,.145,np.abs(x))*band(1.08,.042,.085,y)*smooth(.36,.50,z)
morph("CheekSmile",delta(dy=.024*cheek,dz=.009*cheek))
tuft=smooth(1.85,1.93,y)*band(0,.14,.22,x)
morph("TuftLeft",delta(dx=-.049*tuft));morph("TuftRight",delta(dx=.049*tuft))
bow=band(0,.135,.25,x)*band(.78,.045,.108,y)*smooth(.37,.51,z)
morph("BowBounce",delta(dy=.017*bow,dz=.015*bow))
for side,cx in [('L',.21),('R',-.21)]:
    toe=band(cx,.14,.20,x)*(1-smooth(.045,.095,y))*smooth(.02,.12,z)
    morph("ToeCurl"+side,delta(dy=.020*toe,dz=-.013*toe))
p["targets"]=morphs; mesh=doc["meshes"][0];mesh["extras"]={"targetNames":labels};mesh["weights"]=[0.0]*len(labels)
for node in doc["nodes"]:
 if "weights"in node:node["weights"]=[0.0]*len(labels)
while len(buf)%4:buf.append(0)
doc["buffers"][0]["byteLength"]=len(buf);j=json.dumps(doc,separators=(",",":")).encode();j+=b" "*((-len(j))%4)
target.write_bytes(struct.pack("<III",magic,ver,12+8+len(j)+8+len(buf))+struct.pack("<II",len(j),0x4e4f534a)+j+struct.pack("<II",len(buf),0x004e4942)+buf)
print("Saved",target.name,len(buf),"bytes",N,"original vertices")
