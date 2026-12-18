"""Sample original triangle surfaces once, avoiding raycasting on mobile."""
from pathlib import Path
import struct,json,numpy as np
root=Path(__file__).resolve().parents[1]
with (root/'public/biko/expressive-rig-v14.glb').open('rb') as f:
 f.read(12);n,t=struct.unpack('<II',f.read(8));d=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));buf=f.read(n)
p=d['meshes'][0]['primitives'][0]
def access(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];ct={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];c={'SCALAR':1,'VEC3':3}[a['type']];dt=np.dtype(ct);return np.ndarray((a['count'],c),dtype=dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize))
xyz=access(p['attributes']['POSITION']);tri=xyz[access(p['indices']).ravel().reshape(-1,3)]
a,b,c=tri[:,0],tri[:,1],tri[:,2];v=b-a;w=c-a;det=v[:,0]*w[:,1]-v[:,1]*w[:,0];good=abs(det)>1e-10;a=a[good];v=v[good];w=w[good];det=det[good]
out=[]
for cx in [.278,-.278]:
 z=[]
 for i in range(21):
  u=-1+2*i/20;xx=cx+.153*u
  for j in range(13):
   yy=1.376+.151*np.sqrt(max(0,1-u*u))*(1-2*j/12);dx=xx-a[:,0];dy=yy-a[:,1];s=(dx*w[:,1]-dy*w[:,0])/det;t=(v[:,0]*dy-v[:,1]*dx)/det
   yes=(s>=-1e-5)&(t>=-1e-5)&(s+t<=1.00001)
   depth=(a[:,2]+s*v[:,2]+t*w[:,2])[yes]
   if not len(depth):raise ValueError((xx,yy))
   z.append(round(float(max(depth))+.022,5))
 out.append(z)
(root/'app/lid-depths.ts').write_text('export const lidDepths='+json.dumps(out,separators=(',',':'))+';\n')
