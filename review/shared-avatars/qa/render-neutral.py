# Offline review of the existing approved-source GLB (face WIP).
# This is the actual mesh and texture, NOT game screenshot or generated art.
import bpy, math, os
from mathutils import Vector
from pathlib import Path
out=Path(os.environ['BIKO_QA_OUT'])
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=os.environ['BIKO_QA_GLB'])
def point(obj,at):obj.rotation_euler=(Vector(at)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(0,-5.8,1.1));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=2.35;bpy.context.scene.camera=cam
for loc,power,size,col in [((-3,-4,5),700,4,(1,.91,.76)),((3,-3,3),450,4,(.82,.87,1)),((0,2,4),500,3,(1,.9,.79))]:
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=col;point(o,(0,0,1))
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.use_denoising=False;s.render.resolution_x=420;s.render.resolution_y=420;s.render.resolution_percentage=100;s.world.color=(.16,.16,.16);s.view_settings.view_transform='Standard'
for label,angle in [('front',0),('side',math.pi/2),('rear',math.pi)]:
 cam.location=(math.sin(angle)*5.8,-math.cos(angle)*5.8,1.1);point(cam,(0,0,1));s.render.filepath=str(out/f'biko-neutral-{label}.png');bpy.ops.render.render(write_still=True)
