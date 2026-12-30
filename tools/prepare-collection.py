# Blender 4.3+: blender -b -t 4 --python tools/prepare-collection.py -- input output id thumbnail
import bpy, bmesh, sys, math, re, numpy as np
from mathutils import Vector, Matrix
from collections import defaultdict
src,out,car,thumb=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src);bpy.context.view_layer.update()
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']; originals=list(bpy.context.scene.objects)
def coords(o):return [o.matrix_world@v.co for v in o.data.vertices]
points=[p for o in objs for p in coords(o)]; lo=np.min(points,axis=0); hi=np.max(points,axis=0)
scale=1 if car=='lambo' else 4.79/(hi[1]-lo[1])
# Both cars point towards Blender -Y. Use actual geometry, not inflated transformed bounding boxes.
tireobs=[o for o in objs if (o.name in ['Object_8','Object_9','Object_19','Object_20'] if car=='lambo' else o.name.lower().startswith('tire') and o.data.materials[0].name.startswith('Material_751'))]
tirepts=[p for o in tireobs for p in coords(o)]; ground=min(p.z for p in tirepts)
transform=Matrix.Scale(scale,4)@Matrix.Translation(Vector((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-ground)))
print('TRUE BOUNDS',car,lo,hi,'ground',ground,'scale',scale,flush=True)
# Infer each wheel's original axle from the tire geometry. Original front wheels have baked steering.
pivots={}
for s in [-1,1]:
 for f in [True,False]:
  a=np.array([transform@p for p in tirepts if p.x*s>0 and (p.y<0)==f])
  cov=np.cov(a.T); vals,vec=np.linalg.eigh(cov); axis=Vector(vec[:,0]);axis.z=0;axis.normalize()
  if axis.x<0:axis=-axis
  align=axis.rotation_difference(Vector((1,0,0)))
  rot=align.to_matrix();aligned=np.array([rot@Vector(v) for v in a]);mid=Vector((aligned.min(0)+aligned.max(0))/2);pivot=rot.inverted()@mid
  pivots[(s,f)]=(pivot,rot)
  print('PIVOT',s,f,tuple(round(v,3) for v in pivot),'axis',tuple(round(v,3) for v in axis), 'radius',round((aligned[:,2].max()-aligned[:,2].min())/2,3),flush=True)
buckets=defaultdict(list)
for o in objs:
 name=o.name
 if car=='lambo':
  index=int(name.split('_')[-1].split('.')[0])
  rolling=index in [4,5,6,7,8,9,10,14,15,16,17,18,19,20,21,23]
  caliper=index==12 # Source Object_12 contains duplicate brake-area badges; run clean-lambo-badges.py after export.
 else:
  low=name.lower();rolling=low.startswith(('tire','rim','brake disc'));caliper=bool(re.match(r'brake(?:\d+)?_',low))
 wheel=rolling or caliper
 me=o.data.copy();me.transform(transform@o.matrix_world)
 # Isolate exterior carbon panels only; the original material/map remains unchanged.
 if car=='lambo' and index in [64,76,92]:
  for j,m in enumerate(me.materials):
   if m and m.name=='Carbon_R':
    alt=bpy.data.materials.get('APEX_Exterior_Carbon') or m.copy();alt.name='APEX_Exterior_Carbon';me.materials[j]=alt
 if wheel:
  # Both axles and sides may be packed within one source mesh. Split geometry without material edits.
  for (s,f),(pivot,rot) in pivots.items():
   cp=me.copy();bm=bmesh.new();bm.from_mesh(cp)
   bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x*s<0 or (v.co.y<0)!=f],context='VERTS');bm.to_mesh(cp);bm.free()
   if not len(cp.vertices):bpy.data.meshes.remove(cp);continue
   # Align to a straight axle and re-pivot all pieces together, including rim, tire, cap and rotor.
   cp.transform(rot.to_4x4()@Matrix.Translation(-pivot))
   suffix=('L' if s>0 else 'R')+('F' if f else 'R')
   key=('Bone_Caliper_' if caliper else 'Bone_Wheel_')+suffix
   no=bpy.data.objects.new('Part',cp);bpy.context.collection.objects.link(no);buckets[(key,tuple(pivot))].append(no)
   print('PART',key,name,len(cp.vertices),flush=True)
  bpy.data.meshes.remove(me)
 else:
  no=bpy.data.objects.new('Part',me);bpy.context.collection.objects.link(no);buckets[('Body',(0,0,0))].append(no)
for o in originals:bpy.data.objects.remove(o,do_unlink=True)
for (key,pivot),parts in buckets.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0]
 if len(parts)>1:bpy.ops.object.join()
 ob=parts[0];ob.name=key;ob.location=pivot
 print('GROUP',key,len(ob.data.vertices),[m.name for m in ob.data.materials],flush=True)
bpy.ops.object.select_all(action='DESELECT')
# Preserve all supplied material color factors/maps and physically based material attributes.
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_apply=True,export_yup=True,export_image_format='AUTO')
if thumb=='-':sys.exit(0)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False
scene.render.resolution_x=640;scene.render.resolution_y=320;scene.render.resolution_percentage=100;scene.render.film_transparent=True
scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.48,.48,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
def aim(o,t):o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size in [((0,-3,6),650,5),((5,0,3),500,5),((-4,2,4),600,4),((0,5,3),400,3)]:
 d=bpy.data.lights.new('Softbox','AREA');d.energy=power;d.shape='DISK';d.size=size;o=bpy.data.objects.new('Softbox',d);scene.collection.objects.link(o);o.location=loc;aim(o,(0,0,.5))
d=bpy.data.cameras.new('Camera');o=bpy.data.objects.new('Camera',d);scene.collection.objects.link(o);o.location=(5,-7,2.6);aim(o,(0,0,.6));d.type='ORTHO';d.ortho_scale=5.8;scene.camera=o
scene.render.image_settings.file_format='PNG';scene.render.filepath=thumb;scene.view_settings.view_transform='Khronos PBR Neutral'
bpy.ops.render.render(write_still=True)
