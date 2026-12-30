import fs from 'node:fs'
import assert from 'node:assert/strict'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const [src,dst]=process.argv.slice(2)
const raw=fs.readFileSync(src),jlen=raw.readUInt32LE(12),g=JSON.parse(raw.subarray(20,20+jlen).toString()),bin=raw.subarray(28+jlen)
let offset=0,virtual=0;const parts=[]
function append(b){const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad}const start=offset;parts.push(Buffer.from(b));offset+=b.length;return start}
for(const [i,v] of g.bufferViews.entries()){
 const b=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
 const acc=g.accessors.filter(a=>a.bufferView===i)
 let stride=v.byteStride,mode='ATTRIBUTES'
 if(v.target===34963&&acc.length&&acc.every(a=>a.componentType===5125)){stride=4;mode='INDICES'}
 if(!stride&&v.target===34962&&acc.length===1){const a=acc[0];if(a.count&&b.length%a.count===0)stride=b.length/a.count}
 if(stride&&stride%4===0&&stride<=256&&b.length%stride===0&&b.length>=256){
  const count=b.length/stride,enc=MeshoptEncoder.encodeGltfBuffer(b,count,stride,mode)
  if(enc.length<b.length){const decoded=new Uint8Array(b.length);MeshoptDecoder.decodeGltfBuffer(decoded,count,stride,enc,mode);assert.ok(Buffer.from(decoded).equals(b),'exact buffer view '+i)
   const start=append(enc);virtual=(virtual+3)&~3;v.buffer=1;v.byteOffset=virtual;virtual+=b.length
   v.extensions={...v.extensions,EXT_meshopt_compression:{buffer:0,byteOffset:start,byteLength:enc.length,byteStride:stride,count,mode,filter:'NONE'}}
   continue
  }
 }
 v.buffer=0;v.byteOffset=append(b)
}
const data=Buffer.concat(parts);g.buffers=[{byteLength:data.length},{byteLength:virtual,extensions:{EXT_meshopt_compression:{fallback:true}}}]
g.extensionsUsed=[...new Set([...g.extensionsUsed,'EXT_meshopt_compression'])];g.extensionsRequired=[...new Set([...(g.extensionsRequired||[]),'EXT_meshopt_compression'])]
const json=Buffer.from(JSON.stringify(g)),jp=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),bp=Buffer.concat([data,Buffer.alloc((4-data.length%4)%4)])
const head=Buffer.alloc(20);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+jp.length+bp.length,8);head.writeUInt32LE(jp.length,12);head.writeUInt32LE(0x4e4f534a,16);const bh=Buffer.alloc(8);bh.writeUInt32LE(bp.length);bh.writeUInt32LE(0x004e4942,4)
fs.writeFileSync(dst,Buffer.concat([head,jp,bh,bp]));console.log('Lossless GLB:',raw.length,'->',fs.statSync(dst).size)
