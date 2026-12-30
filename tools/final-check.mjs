import fs from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader,MeshoptDecoder} from 'three-stdlib'
import * as T from 'three'
import {FLEET,colorsFor,priceFor,vehicleHref,vehicleFromHash,paintThemeIndex} from '../src/fleet.js'
import {paintMaterial,blackTrim,BMW_RED,LAMBO_PURPLE,LAMBO_GREEN,warmRedHeadlight} from '../src/finishes.js'
import {TAIL_LIGHTS,HEAD_LIGHTS} from '../src/lights.js'
import {drivePose,PAINT_CYCLE_MS} from '../src/motion.js'
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
assert.equal(FLEET.length,3)
assert.ok(paintMaterial('lambo','APEX_Exterior_Carbon')&&!blackTrim('lambo','APEX_Exterior_Carbon'))
assert.ok(blackTrim('lambo','Material')&&blackTrim('lambo','TIRE32')&&!paintMaterial('lambo','Material.013'))
assert.equal(colorsFor(FLEET[1])[1][1],LAMBO_PURPLE);assert.equal(colorsFor(FLEET[1])[2][1],LAMBO_GREEN);assert.equal(colorsFor(FLEET[2])[2][1],BMW_RED)
assert.equal(warmRedHeadlight('bmw',BMW_RED,true),true);assert.equal(warmRedHeadlight('bmw',BMW_RED,false),false);assert.equal(warmRedHeadlight('bmw',FLEET[2].paint,true),false)
for(const car of FLEET)assert.ok(fs.statSync('public/cars/shadows/'+car.id+'.png').size>1000)
assert.equal(PAINT_CYCLE_MS,2800)
assert.ok(drivePose(.575).steer<=-34)
assert.equal(drivePose(.9).steer,-27)
assert.equal(drivePose(.40).headlight,0)
assert.equal(drivePose(.55).headlight,1)
assert.equal(drivePose(1).headlight,1)
for(const car of FLEET){
 assert.equal(vehicleFromHash(vehicleHref(car)),car);assert.equal(priceFor(car),'Price on request')
 assert.equal(colorsFor(car)[0][1],car.paint);assert.ok(colorsFor(car).length>=3)
 assert.equal(paintThemeIndex(car,2),car.id==='lambo'?5:2)
 const b=fs.readFileSync('public/models/'+car.file)
 const {scene}=await new GLTFLoader().setMeshoptDecoder(typeof MeshoptDecoder==='function'?MeshoptDecoder():MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 scene.updateMatrixWorld(true)
 const rules=TAIL_LIGHTS[car.id],materialNames=new Set(),points=[],front=[],v=new T.Vector3()
 let paintCount=0
 scene.traverse(o=>{if(!o.isMesh)return;const m=o.material;materialNames.add(m.name)
  if(paintMaterial(car.id,m.name))paintCount++
  if(HEAD_LIGHTS[car.id][m.name]?.halo){for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);if(v.z>1.15)front.push(v.clone())}}
  if(rules[m.name]?.halo){for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);if(v.z<-.95)points.push(v.clone())}}
 })
 assert.ok(paintCount>0,car.id+' paint material')
 assert.ok(front.length>20&&front.some(v=>v.x<-.3)&&front.some(v=>v.x>.3),car.id+' actual front lamp geometry')
 assert.ok(points.length>20,car.id+' real lamp geometry')
 assert.ok(points.some(v=>v.x<-.3)&&points.some(v=>v.x>.3),car.id+' lamps on both sides')
 assert.ok(points.every(v=>v.z<-.95))
 if(car.id==='lambo')assert.ok(materialNames.has('Carbon_R')&&materialNames.has('APEX_Exterior_Carbon')&&['Material','TIRE32','Material.013'].every(m=>materialNames.has(m)),'separate exterior carbon and original cabin')
 console.log('PASS',car.id,'actual lamp mesh points',points.length,'paint groups',paintCount,'route and original + custom finishes')
}
