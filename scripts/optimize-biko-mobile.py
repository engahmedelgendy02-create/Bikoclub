"""Create lower-resolution mobile texture while preserving geometry, bones and morphs."""
import io, json, struct
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[1]/"public"/"biko"
src=root/"protected-face-v7.glb"
dst=root/"protected-face-mobile-v13.glb"
with src.open("rb") as f:
 magic,version,length=struct.unpack("<III",f.read(12))
 assert magic==0x46546c67 and version==2
 n,chunk=struct.unpack("<II",f.read(8)); assert chunk==0x4e4f534a; doc=json.loads(f.read(n))
 n,chunk=struct.unpack("<II",f.read(8)); assert chunk==0x004e4942; buf=f.read(n)
view=doc["bufferViews"][doc["images"][0]["bufferView"]]
off,oldlen=view.get("byteOffset",0),view["byteLength"]
im=Image.open(io.BytesIO(buf[off:off+oldlen])).convert("RGB")
im.thumbnail((1024,1024),Image.Resampling.LANCZOS)
out=io.BytesIO();im.save(out,"JPEG",quality=88,optimize=True,subsampling=0)
data=out.getvalue()
oldend=(off+oldlen+3)&~3; newdata=data+b"\0"*((-len(data))%4)
delta=len(newdata)-(oldend-off)
for v in doc["bufferViews"]:
 if v is not view and v.get("byteOffset",0)>=oldend: v["byteOffset"]=v.get("byteOffset",0)+delta
view["byteLength"]=len(data)
buf=buf[:off]+newdata+buf[oldend:]
doc["buffers"][0]["byteLength"]=len(buf)
j=json.dumps(doc,separators=(",",":")).encode(); j+=b" "*((-len(j))%4)
buf+=b"\0"*((-len(buf))%4)
dst.write_bytes(struct.pack("<III",magic,version,12+8+len(j)+8+len(buf))+struct.pack("<II",len(j),0x4e4f534a)+j+struct.pack("<II",len(buf),0x004e4942)+buf)
print(f"{src.stat().st_size:,} → {dst.stat().st_size:,} bytes; unchanged mesh, {im.size} texture")
