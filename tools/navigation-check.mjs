import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {engineeringDuration,smoother} from '../src/motion.js'
const source=fs.readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8')
const code=source.slice(source.indexOf('let smoothScroller=null'),source.indexOf('function useNear('))
let calls=[],click,cleanup,timers=[],curtainVisible=false,stopped=false
const sections=Object.fromEntries(Object.entries({top:0,performance:1300,engineering:2100,configure:9400,purchase:10800}).map(([id,top])=>[id,{id,getBoundingClientRect:()=>({top}),offsetHeight:1000,offsetTop:top}]))
const window={scrollY:0,innerHeight:1000,setTimeout(fn){timers.push(fn);return timers.length},scrollTo(){}}
const document={getElementById:id=>sections[id],createElement:()=>({setAttribute(){},classList:{add(){curtainVisible=true},remove(){curtainVisible=false}},remove(){}}),body:{appendChild(){}},addEventListener(_,fn){click=fn},removeEventListener(){}}
class Lenis{constructor(){} raf(){} scrollTo(target,options){calls.push({target,options})}stop(){stopped=true}start(){stopped=false}destroy(){}}
const context={window,document,Lenis,reduced:()=>false,engineeringDuration,smoother,HERO_EXIT_SECONDS:4.2,HERO_WHEEL_SCALE:.55,useEffect:fn=>cleanup=fn(),requestAnimationFrame:()=>1,cancelAnimationFrame(){},clearTimeout(){timers=[]},setTimeout:window.setTimeout}
vm.runInNewContext(code+'\nuseSmoothScrolling()',context)
const go=(id,nav=true)=>click({target:{closest:()=>({getAttribute:()=> '#'+id,closest:()=>nav})},button:0,preventDefault(){}})
go('engineering');assert.equal(calls.length,1);assert.equal(calls[0].target,2100)
const duration=calls[0].options.duration
assert.ok(Math.abs(smoother(4.2/duration)*2100-1300)<.001)
assert.ok(smoother(4.21/duration)>smoother(4.19/duration))
go('performance',false);assert.equal(calls[1].options.duration,4.2)
for(const id of ['configure','purchase']){
 const before=calls.length;go(id);assert.ok(stopped&&curtainVisible);assert.equal(calls.length,before)
 timers.shift()();assert.equal(calls.length,before+1);assert.equal(calls.at(-1).target.id,id);assert.equal(calls.at(-1).options.immediate,true)
 timers.shift()();assert.ok(!stopped&&!curtainVisible)
}
cleanup()
console.log('PASS — Engineering is continuous and matches down-arrow marker timing; Configure and Ownership navigate directly behind a short transition')
