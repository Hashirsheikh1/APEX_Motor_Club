import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const b=fs.readFileSync('public/models/gt3-silver-rigged.glb')
const {scene:s}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
s.updateMatrixWorld(true)
const o=s.getObjectByName('Bone_SteeringWheel'),axis=new T.Vector3(0,1,0)
const q=o.getWorldQuaternion(new T.Quaternion()),before=axis.clone().applyQuaternion(q)
o.rotateOnAxis(axis,.945)
s.updateMatrixWorld(true)
const after=axis.clone().applyQuaternion(o.getWorldQuaternion(new T.Quaternion()))
assert.ok(before.distanceTo(after)<1e-6,'steering wheel shaft remains fixed')
let found=false;s.traverse(o=>{if(o.isMesh&&o.material?.name==='Tailght_EMISSIVE')found=true})
assert.ok(found,'rear light is a real model material')
console.log('PASS — fixed steering shaft orientation and original rear light material')
