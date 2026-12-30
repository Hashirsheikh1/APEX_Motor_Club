// Offline, geometry-aligned shadow masks. No runtime model scan or shadow render pass.
import fs from 'node:fs'
import {GLTFLoader,MeshoptDecoder} from 'three-stdlib'
import * as T from 'three'
import {FLEET} from '../src/fleet.js'
import {execFileSync} from 'node:child_process'
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
const W=420,H=720,scale=100
fs.mkdirSync('public/cars/shadows',{recursive:true})
for(const car of FLEET){
 const buf=fs.readFileSync('public/models/'+car.file)
 const {scene}=await new GLTFLoader().setMeshoptDecoder(typeof MeshoptDecoder==='function'?MeshoptDecoder():MeshoptDecoder).parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'')
 scene.updateMatrixWorld(true)
 const full=new Uint8Array(W*H),low=new Uint8Array(W*H),v=new T.Vector3()
 const wheels=['LF','RF','LR','RR'].map(side=>scene.getObjectByName('Bone_Wheel_'+side)?.getWorldPosition(new T.Vector3())).filter(Boolean).map(p=>[p.x*scale+W/2,p.z*scale+H/2])
 // Scan-convert each real model triangle from above onto the ground.
 function triangle(mask,a,b,c){
  const min=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),max=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])))
  if(min>max)return
  for(let y=min;y<=max;y++){
   let left=Infinity,right=-Infinity
   for(const [p,q] of [[a,b],[b,c],[c,a]]){
    const dy=q[1]-p[1];if(Math.abs(dy)<1e-7||y<Math.min(p[1],q[1])||y>Math.max(p[1],q[1]))continue
    const x=p[0]+(q[0]-p[0])*(y-p[1])/dy;left=Math.min(left,x);right=Math.max(right,x)
   }
   if(left<=right)mask.fill(255,y*W+Math.max(0,Math.min(W,Math.floor(left))),y*W+Math.max(0,Math.min(W,Math.ceil(right)+1)))
  }
 }
 scene.traverse(o=>{
  if(!o.isMesh)return
  const p=o.geometry.attributes.position,idx=o.geometry.index,verts=[]
  for(let i=0;i<p.count;i++){o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld);verts.push([v.x*scale+W/2,v.z*scale+H/2,v.y])}
  const n=idx?idx.count:p.count
  for(let i=0;i+2<n;i+=3){
   const a=verts[idx?idx.getX(i):i],b=verts[idx?idx.getX(i+1):i+1],c=verts[idx?idx.getX(i+2):i+2]
   triangle(full,a,b,c)
   const cx=(a[0]+b[0]+c[0])/3,cz=(a[1]+b[1]+c[1])/3
   if(Math.max(a[2],b[2],c[2])<.19&&wheels.some(([wx,wz])=>Math.abs(cx-wx)<24&&Math.abs(cz-wz)<37))triangle(low,a,b,c)
  }
 })
 const tmp='/tmp/apex-shadow-'+car.id
 fs.writeFileSync(tmp+'-full.raw',full);fs.writeFileSync(tmp+'-low.raw',low)
 execFileSync('python',['tools/compose-shadow.py',tmp,String(W),String(H),'public/cars/shadows/'+car.id+'.png'])
 console.log('Baked',car.id,'actual ground silhouette')
}
