import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const source=fs.readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8')
const found=[...source.matchAll(/ctx\.createRadialGradient\(([^)]*)\)/g)]
assert.equal(found.length,2,'front/rear-light gradients')
for(const [,args] of found){
 const ctx={createRadialGradient(...values){assert.equal(values.length,6,'Canvas 2D requires six coordinates and radii');assert.ok(values.every(Number.isFinite));assert.ok(values[2]>=0&&values[5]>0);return {}}}
 vm.runInNewContext('ctx.createRadialGradient('+args+')',{ctx})
}
console.log('PASS — front/rear-light Canvas gradients both supply six valid arguments')
