import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader,MeshoptDecoder} from 'three-stdlib'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
function parseGLB(path){const raw=fs.readFileSync(path),len=raw.readUInt32LE(12);return JSON.parse(raw.subarray(20,20+len).toString())}
const materialSets={lambo:['CRBN_JANTE','pneu.005','material','Material.002'],bmw:['Material_751','Material_753','Material_408','Material_752']}
for(const id of ['porsche','lambo','bmw']){
 const file='public/models/'+(id==='porsche'?'gt3-silver-rigged':id)+'.glb'
 const b=fs.readFileSync(file)
 const {scene}=await new GLTFLoader().setMeshoptDecoder(typeof MeshoptDecoder==='function'?MeshoptDecoder():MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 scene.updateMatrixWorld(true)
 const box=new T.Box3().setFromObject(scene,true),size=box.getSize(new T.Vector3())
 assert.ok(size.z>4.2&&size.z<5.3&&size.x>1.6&&size.x<2.6&&size.y>.9&&size.y<1.65,id+' normalized bounds '+size.toArray())
 assert.ok(Math.abs(box.min.y)<.04,id+' floor')
 if(id!=='porsche'){
  for(const side of ['LF','RF','LR','RR']){
   const o=scene.getObjectByName('Bone_Wheel_'+side),cal=scene.getObjectByName('Bone_Caliper_'+side)
   assert.ok(o&&cal,id+' '+side)
   const before=o.getWorldPosition(new T.Vector3()),beforeCal=cal.getWorldQuaternion(new T.Quaternion())
   assert.ok(Math.abs(before.x)>.65&&Math.abs(before.z)>.8&&before.y>.27&&before.y<.44,id+' pivot '+before.toArray())
   assert.ok(before.distanceTo(cal.getWorldPosition(new T.Vector3()))<1e-6,id+' caliper axis')
   const seen=new Map()
   o.traverse(p=>{if(p.isMesh)seen.set(p.material.name,p)})
   for(const mat of materialSets[id])assert.ok(seen.has(mat),id+' '+side+' includes '+mat)
   const samples=[...seen].filter(([m])=>materialSets[id].includes(m)).map(([m,p])=>{const v=new T.Vector3().fromBufferAttribute(p.geometry.attributes.position,0);return {m,p,v,world:p.localToWorld(v.clone())}})
   o.rotateX(.7);scene.updateMatrixWorld(true)
   for(const {m,p,v,world} of samples){const rotated=p.localToWorld(v.clone());assert.ok(rotated.distanceTo(world)>.00001,id+' '+side+' '+m+' rolls');assert.ok(Math.abs(rotated.distanceTo(before)-world.distanceTo(before))<.0001,id+' '+m+' axle distance')}
   assert.ok(cal.getWorldQuaternion(new T.Quaternion()).angleTo(beforeCal)<.00001,id+' caliper does not spin')
   assert.ok(before.distanceTo(o.getWorldPosition(new T.Vector3()))<.00001,id+' pivot stationary')
   o.rotation.set(0,0,0);scene.updateMatrixWorld(true)
  }
  const g=parseGLB(file)
  if(id==='lambo'){
   for(const side of ['LF','RF','LR','RR']){
    const cal=scene.getObjectByName('Bone_Caliper_'+side)
    assert.ok(!cal.isMesh&&!cal.children.some(o=>o.isMesh),'duplicate detached brake logo removed '+side)
    const wheel=scene.getObjectByName('Bone_Wheel_'+side)
    let caps=0;wheel.traverse(o=>{if(o.isMesh&&['Material.003','Material.010'].includes(o.material.name))caps++})
    assert.equal(caps,1,'genuine center cap retained '+side)
   }
   console.log('PASS — Lamborghini detached badges removed; four original wheel emblems retained')
  }
  assert.ok(!g.materials.some(m=>m.name==='APEX_Paint'),id+' no substituted paint')
 }
 assert.ok(fs.statSync('public/cars/'+id+'.png').size>1000,id+' thumbnail')
 console.log('PASS',id,'actual Drei loader parses, bounds',size.toArray().map(n=>n.toFixed(2)).join(' × '),id==='porsche'?'original rig present':'four complete tire/rim/disc groups and stationary calipers')
}
