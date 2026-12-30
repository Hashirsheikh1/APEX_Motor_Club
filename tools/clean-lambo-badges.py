# Remove only the four disconnected brake-area duplicate badge meshes.
# Preserve the wheel pivot nodes, actual hub emblems, hood badge, body lettering and all binary geometry/texture data.
import json,struct,sys,pathlib
p=pathlib.Path(sys.argv[1])
raw=p.read_bytes()
magic,version,total=struct.unpack_from('<4sII',raw)
assert magic==b'glTF' and version==2 and total==len(raw)
n,typ=struct.unpack_from('<II',raw,12)
assert typ==0x4e4f534a
j=json.loads(raw[20:20+n])
removed=[]
for node in j['nodes']:
 if node.get('name','') in ['Bone_Caliper_'+s for s in ['LF','RF','LR','RR']] and 'mesh' in node:
  mesh=j['meshes'][node['mesh']]
  assert all(j['materials'][pr['material']]['name']=='Material.003' for pr in mesh['primitives']),node['name']
  removed.append(node['name']);del node['mesh']
assert len(removed)==4,removed
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
rest=raw[20+n:]
out=struct.pack('<4sII',magic,version,20+len(js)+len(rest))+struct.pack('<II',len(js),typ)+js+rest
p.write_bytes(out)
print('Removed duplicate badge mesh instances:',', '.join(removed))
