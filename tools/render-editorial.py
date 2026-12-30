# Cinematic half-car studio photograph rendered directly from supplied GLBs.
import bpy,sys,math
from mathutils import Vector,Matrix
src,out,car=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src);bpy.context.view_layer.update()
# Object_12 contains duplicated floating brake-area lettering, not the genuine hub caps.
if car=='lambo':
 for o in list(bpy.context.scene.objects):
  if o.type=='MESH' and o.name=='Object_12':bpy.data.objects.remove(o,do_unlink=True)
objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
pts=[o.matrix_world@v.co for o in objs for v in o.data.vertices]
lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)])
scale={'porsche':4.61,'lambo':4.98,'bmw':4.79}[car]/(hi.y-lo.y)
trans=Matrix.Scale(scale,4)@Matrix.Translation(Vector((-(lo.x+hi.x)/2,-(lo.y+hi.y)/2,-lo.z)))
for o in list(bpy.context.scene.objects):
 if o.parent is None:o.matrix_world=trans@o.matrix_world
# source Porsche's paint matches the approved pearl-silver configuration.
if car=='porsche':
 for m in bpy.data.materials:
  if m.name in ['CarPaint_flake','ext_Body_Paint'] and m.use_nodes:
   bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
   if bs:bs.inputs['Base Color'].default_value=(.69,.72,.75,1);bs.inputs['Metallic'].default_value=.36;bs.inputs['Roughness'].default_value=.23
scene=bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.008))
floor=bpy.context.object;m=bpy.data.materials.new('Pearl grey cyclorama');m.use_nodes=True;bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.56,.58,.60,1);bs.inputs['Roughness'].default_value=1;bs.inputs['Metallic'].default_value=0;bs.inputs['Specular IOR Level'].default_value=0;floor.data.materials.append(m)
scene.world=bpy.data.worlds.new('Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.48,.49,.50,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.38
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for loc,energy,sx,sy,color in [((-3,-4,4.2),730,4,1.25,(.86,.93,1)),((4,-1,3),1100,4,1.5,(1,.94,.87)),((0,3,4.5),1550,4,2,(.8,.9,1)),((0,-4,2.4),130,2,.45,(.92,.96,1))]:
 d=bpy.data.lights.new('Studio softbox','AREA');d.energy=energy;d.shape='RECTANGLE';d.size=sx;d.size_y=sy;d.color=color;o=bpy.data.objects.new('Studio softbox',d);scene.collection.objects.link(o);o.location=loc;aim(o,(0,0,.55))
d=bpy.data.cameras.new('Editorial camera');o=bpy.data.objects.new('Editorial camera',d);scene.collection.objects.link(o)
# Low, near-front view with the car consciously cropped by the right edge.
o.location=(.50,-7.7,1.36 if car!='bmw' else 1.50);aim(o,(-.76,-.25,.61 if car!='bmw' else .72));d.type='ORTHO';d.ortho_scale=2.9;scene.camera=o
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=False
scene.render.resolution_x=1280;scene.render.resolution_y=850;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath=out;scene.view_settings.view_transform='AgX'
if out.endswith('-thumb.png'):
 floor.hide_render=True;scene.render.film_transparent=True
 o.location=(5,-7,2.6);aim(o,(0,0,.6));d.ortho_scale=5.8
 scene.render.resolution_x=640;scene.render.resolution_y=320
 scene.cycles.samples=24;scene.view_settings.view_transform='Khronos PBR Neutral'
bpy.ops.render.render(write_still=True)
