"""Preserves source GLB assets and adds rigid, one-weight glTF skins."""
import json,struct,sys
from pathlib import Path
import numpy as np
src,dst=map(Path,sys.argv[1:3])
with src.open('rb') as f:
 f.read(12); n,_=struct.unpack('<II',f.read(8)); g=json.loads(f.read(n)); n,_=struct.unpack('<II',f.read(8)); data=bytearray(f.read(n))
nodes=g['nodes']; world={}; parents={}
def traverse(i,p):
 w=p@np.array(nodes[i].get('matrix',np.eye(4).flatten())).reshape(4,4).T
 world[i]=w
 for j in nodes[i].get('children',[]):parents[j]=i;traverse(j,w)
for i in g['scenes'][g.get('scene',0)]['nodes']:traverse(i,np.eye(4))
# Existing hand-authored mechanical pivots become genuine glTF joint nodes.
rig={298:'Bone_Wheel_LF',313:'Bone_Wheel_LR',331:'Bone_Wheel_RR',346:'Bone_Wheel_RF',310:'Bone_Caliper_RR',325:'Bone_Caliper_RF',328:'Bone_Caliper_LF',343:'Bone_Caliper_LR',358:'Bone_Disc_RR',361:'Bone_Disc_RF',364:'Bone_Disc_LR',367:'Bone_Disc_LF',248:'Bone_SteeringWheel',88:'Bone_RearWing'}
for i,name in rig.items():nodes[i]['name']=name
# Keep all rigid geometry rigid, with exact model-space bind transforms.
def accessor(blob,ctype,count,typ,target=None):
 while len(data)%4:data.append(0)
 v={'buffer':0,'byteOffset':len(data),'byteLength':len(blob)}
 if target:v['target']=target
 g['bufferViews'].append(v); data.extend(blob)
 a={'bufferView':len(g['bufferViews'])-1,'componentType':ctype,'count':count,'type':typ}
 g['accessors'].append(a);return len(g['accessors'])-1
g['skins']=[]; cache={}; count=0
for i,node in enumerate(nodes):
 if 'mesh' not in node:continue
 p=parents.get(i)
 while p is not None and p not in rig:p=parents.get(p)
 if p is None:continue
 # The joint is already in the mesh ancestry. Skinning uses the original
 # mesh-relative inverse bind matrix, preserving the untouched bind pose.
 ibm=np.linalg.inv(world[p])@world[i]
 ia=accessor(np.asarray(ibm.T,dtype='<f4').tobytes(),5126,1,'MAT4')
 g['skins'].append({'name':rig[p]+'_'+str(i),'joints':[p],'inverseBindMatrices':ia})
 node['skin']=len(g['skins'])-1
 for prim in g['meshes'][node['mesh']]['primitives']:
  n=g['accessors'][prim['attributes']['POSITION']]['count']
  if n not in cache:
   joints=accessor(bytes(n*4),5121,n,'VEC4',34962)
   weights=np.zeros((n,4),dtype='<f4');weights[:,0]=1
   cache[n]=(joints,accessor(weights.tobytes(),5126,n,'VEC4',34962))
  prim['attributes']['JOINTS_0'],prim['attributes']['WEIGHTS_0']=cache[n]
 count+=1
# Pearl silver-white. Preserve original glass, trim, carbon and decals.
for i in [0,1]:
 mat=g['materials'][i]; p=mat['pbrMetallicRoughness'];p.update(baseColorFactor=[.73,.76,.79,1],metallicFactor=.36,roughnessFactor=.23)
 mat.setdefault('extensions',{})['KHR_materials_clearcoat']={'clearcoatFactor':1,'clearcoatRoughnessFactor':.13}
g['buffers'][0]['byteLength']=len(data)
j=json.dumps(g,separators=(',',':')).encode();j+=b' '*((-len(j))%4);data+=b'\0'*((-len(data))%4)
with dst.open('wb') as f:
 f.write(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(data)));f.write(struct.pack('<II',len(j),0x4e4f534a));f.write(j);f.write(struct.pack('<II',len(data),0x4e4942));f.write(data)
print('Rigged',count,'meshes with',len(rig),'bone pivots; output',dst)
