import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import fs from 'node:fs'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
async function load(p){const b=fs.readFileSync(p);return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene}
const source=await load('../upload/porsche_911_gt3_rs_weissach.glb'),rig=await load('public/models/gt3-silver-rigged.glb')
source.updateMatrixWorld(true);rig.updateMatrixWorld(true)
let count=0, max=0
rig.traverse(o=>{if(!o.isSkinnedMesh)return;const original=source.getObjectByName(o.name);if(!original?.isMesh)throw Error('No source '+o.name);o.skeleton.update();const n=o.geometry.attributes.position.count;for(const i of [0,Math.floor(n/2),n-1]){const a=original.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(original.matrixWorld),b=o.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(o.matrixWorld);max=Math.max(max,a.distanceTo(b))}count++})
console.log('Rigged meshes:',count,'maximum bind-pose sample error:',max)
if(max>.0001||count!==50)throw Error('Rig verification failed')
const wheel=rig.getObjectByName('Bone_Wheel_LF');const mesh=wheel.getObjectByProperty('isSkinnedMesh',true);const a=mesh.getVertexPosition(0,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);wheel.rotateX(.5);rig.updateMatrixWorld(true);mesh.skeleton.update();const b=mesh.getVertexPosition(0,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);console.log('Wheel bone movement:',a.distanceTo(b));if(a.distanceTo(b)<.0001)throw Error('Wheel rig does not move')
