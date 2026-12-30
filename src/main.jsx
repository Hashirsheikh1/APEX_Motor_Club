import React,{Suspense,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {useGLTF,useTexture,Environment,Lightformer} from '@react-three/drei'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js'
import * as THREE from 'three'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import {clamp,smooth,eased,segment,smoother,heroIntro,heroPose,drivePose,HERO_START,HERO_INTRO_END,STORY_PARK,STORY_ENTRY_END,storyEntry,parkBrakeCompression,PARK_BRAKE_DURATION,HERO_EXIT_SECONDS,HERO_WHEEL_SCALE,storyChapter,engineeringDuration,configTravel,CONFIG_WHEEL_RADIUS,PAINT_CYCLE_MS,CONFIG_DEFAULT_ANGLE,CONFIG_DEFAULT_ZOOM,CONFIG_DEFAULT_STEER,CONFIG_ROAD_REPEAT,configRoadOffset,storyTextOpacity} from './motion.js'
import './style.css'
import {FLEET,colorsFor,genericChapters,paintThemeIndex,paintSwatch,priceFor,vehicleHref,vehicleFromHash} from './fleet.js'
import {TAIL_LIGHTS,HEAD_LIGHTS} from './lights.js'
import {BMW_RED,paintMaterial,blackTrim,warmRedHeadlight} from './finishes.js'

useGLTF.preload(FLEET[0].url)
const shadowURL=car=>import.meta.env.BASE_URL+'cars/shadows/'+car.id+'.png'
FLEET.forEach(car=>useTexture.preload(shadowURL(car)))
const AX=new THREE.Vector3(1,0,0),AY=new THREE.Vector3(0,1,0),AZ=new THREE.Vector3(0,0,1)
const FINISH_THEMES=[
 {'--finish-bg':'#eeeeef','--finish-stage':'#dfe3e5','--finish-glow':'#ffffff','--finish-ink':'#222426','--finish-secondary':'#686e72','--finish-accent':'#939a9e','--finish-word':'#a9b0b4','--finish-panel':'#ffffff','--finish-border':'#bdc3c6'},
 {'--finish-bg':'#22282d','--finish-stage':'#4a535c','--finish-glow':'#9ca7ae','--finish-ink':'#f4f6f7','--finish-secondary':'#d0d7db','--finish-accent':'#a7b4bf','--finish-word':'#c1cbd0','--finish-panel':'#303940','--finish-border':'#71808a'},
 {'--finish-bg':'#210305','--finish-stage':'#3a0508','--finish-glow':'#56070a','--finish-ink':'#fff3f1','--finish-secondary':'#d3b4b5','--finish-accent':'#da4351','--finish-word':'#a22636','--finish-panel':'#350b12','--finish-border':'#702030'},
 {'--finish-bg':'#e4edf1','--finish-stage':'#acc4d2','--finish-glow':'#f5fcff','--finish-ink':'#20343f','--finish-secondary':'#425967','--finish-accent':'#537c91','--finish-word':'#7397ac','--finish-panel':'#f4fafc','--finish-border':'#91aebb'},
 {'--finish-bg':'#160b22','--finish-stage':'#281039','--finish-glow':'#56336b','--finish-ink':'#f5edf9','--finish-secondary':'#c4b3d3','--finish-accent':'#9357bc','--finish-word':'#86529e','--finish-panel':'#21112f','--finish-border':'#62437a'},
 {'--finish-bg':'#091b12','--finish-stage':'#132d1d','--finish-glow':'#335c3d','--finish-ink':'#f0f6ee','--finish-secondary':'#b6ceba','--finish-accent':'#5fc46b','--finish-word':'#5b8961','--finish-panel':'#142b1c','--finish-border':'#3c6644'}
]
const VIEWS=[['Side',0],['Front',Math.PI/2],['Rear',-Math.PI/2],['3/4',CONFIG_DEFAULT_ANGLE]]
const CHAPTERS=[
 {word:'AERO',eyebrow:'01 / AERODYNAMICS',title:'Every line. A purpose.',copy:'Functional air channels and an adjustable rear wing channel the air around the RS.'},
 {word:'POWER',eyebrow:'02 / POWERTRAIN',title:'525 PS. Fully alive.',copy:'A naturally aspirated flat-six, engineered for an extraordinary response.'},
 {word:'PRECISION',eyebrow:'03 / HANDLING',title:'Built for the apex.',copy:'A wide stance and driver-focused chassis bring precision to every corner.'},
 {word:'BALANCE',eyebrow:'04 / CHASSIS',title:'Feel every corner.',copy:'The RS brings steering response and chassis balance together for a confident connection to the road.'},
 {word:'DRIFT',eyebrow:'05 / CONTROL',title:'Find the limit.',copy:'A cinematic view of the RS rotating through the corner.'},
 {word:'FOCUS',eyebrow:'06 / THE FINAL APPROACH',title:'Composure in motion.',copy:'Back on line. Bringing every last metre to a measured stop.'}
]
const DETAIL_VIEWS={
 cockpit:{name:'Cockpit',title:'Inside the RS.',copy:'Explore the driver-focused dashboard, steering wheel and sculpted seating.',position:[.34,.95,-.43],target:[.30,.74,.56],fov:67,inside:true},
 wheels:{name:'Wheels & brakes',title:'Control at the contact patch.',copy:'Take a closer look at the wheel, disc and brake caliper.',position:[-2.6,.75,2.3],target:[-.81,.37,1.26],fov:35},
 aero:{name:'Rear wing',title:'Air, under control.',copy:'The signature wing gives the RS an unmistakable track-focused silhouette.',position:[-3.4,2.4,-3.7],target:[0,1.13,-1.99],fov:34},
 front:{name:'Front design',title:'Purpose in every surface.',copy:'Explore the front intake geometry and unmistakable headlight design.',position:[-2.0,1.6,4.15],target:[0,.64,1.55],fov:36},
 steering:{name:'Steering wheel',title:'In your hands.',copy:'A close view of the wheel, its controls and the instrument cluster.',position:[.34,.86,-.26],target:[.34,.72,.27],fov:57,inside:true},
 seats:{name:'Sport seats',title:'Held in place.',copy:'Explore the sculpted seat surfaces and cockpit trim.',position:[0,.90,.42],target:[0,.62,-.50],fov:75,inside:true},
 tail:{name:'Rear lighting',title:'A signature in red.',copy:'The sculpted rear light strip and rear bodywork.',position:[-1.08,.92,-3.85],target:[0,.72,-1.98],fov:34,light:true},
 exhaust:{name:'Exhaust & diffuser',title:'Sculpted for airflow.',copy:'A low perspective on the central exhaust outlets and rear diffuser.',position:[-.53,.40,-3.65],target:[0,.24,-2.13],fov:34}
}
const DETAIL_OVERRIDES={
 lambo:{
  cockpit:{position:[.34,.92,-.31],target:[.33,.72,.34],fov:70},
  steering:{position:[.35,.86,-.15],target:[.356,.748,.15],fov:58},
  seats:{position:[0,.91,.36],target:[0,.56,-.36],fov:75},
  wheels:{position:[-2.65,.75,2.12],target:[-.86,.36,1.22],fov:34},
  aero:{position:[-3.3,2.1,-3.7],target:[0,1.05,-1.97],fov:36},
  tail:{position:[-1.05,.87,-3.85],target:[0,.70,-2.16],fov:35}
 },
 bmw:{
  cockpit:{position:[.38,1.12,-.30],target:[.38,.89,.60],fov:68},
  steering:{position:[.38,1.02,-.07],target:[.38,.90,.40],fov:57},
  seats:{position:[0,1.08,.52],target:[0,.76,-.45],fov:72},
  wheels:{position:[-2.57,.74,2.6],target:[-.81,.34,1.55],fov:35},
  aero:{position:[-3.2,2.0,-3.7],target:[0,1.0,-1.96],fov:35},
  tail:{position:[-1.15,1.03,-3.83],target:[0,.86,-2.06],fov:37}
 }
}
const detailView=(car,id)=>({...DETAIL_VIEWS[id],...DETAIL_OVERRIDES[car.id]?.[id]})
const reduced=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches
let smoothScroller=null
function scrollToSlow(target,duration=2.6,onComplete){
 const y=typeof target==='number'?target:target.getBoundingClientRect().top+window.scrollY
 if(reduced()){if(smoothScroller)smoothScroller.scrollTo(y,{immediate:true,force:true});else window.scrollTo({top:y,behavior:'instant'});onComplete?.();return}
 if(smoothScroller){smoothScroller.scrollTo(y,{duration,easing:smoother,lock:false,force:true,onComplete});return}
 window.scrollTo({top:y,behavior:'smooth'})
}
function useSmoothScrolling(){
 useEffect(()=>{
  const lenis=new Lenis({lerp:.065,smoothWheel:true,syncTouch:false,wheelMultiplier:.82,touchMultiplier:1,virtualScroll:e=>{const hero=document.getElementById('top');if(e.event?.type==='wheel'){
   const y=window.scrollY,story=document.getElementById('engineering')
   if(hero&&y<hero.offsetHeight-window.innerHeight)e.deltaY*=HERO_WHEEL_SCALE
   else if(story&&y>=story.offsetTop&&y<story.offsetTop+story.offsetHeight-window.innerHeight)e.deltaY*=.64
  }return true},autoRaf:false,anchors:false,smoothKeyboard:true,prevent:node=>node instanceof HTMLElement&&(node.closest('dialog[open]')||node.matches('input,textarea,select'))})
  smoothScroller=lenis;let raf=0
  const frame=t=>{lenis.raf(t);raf=requestAnimationFrame(frame)};raf=requestAnimationFrame(frame)
  const curtain=document.createElement('div')
  curtain.className='nav-transition';curtain.setAttribute('aria-hidden','true');document.body.appendChild(curtain)
  let transitionTimer=0,transitioning=false
  const resetTransition=()=>{
   clearTimeout(transitionTimer);curtain.classList.remove('is-visible')
   if(transitioning){transitioning=false;lenis.start()}
  }
  const direct=el=>{
   if(reduced()){lenis.scrollTo(el,{immediate:true,force:true});return}
   // Hide intervening scroll positions: transition only from current view to destination.
   transitioning=true;lenis.stop();curtain.classList.add('is-visible')
   transitionTimer=window.setTimeout(()=>{
    lenis.scrollTo(el,{immediate:true,force:true})
    transitionTimer=window.setTimeout(()=>{curtain.classList.remove('is-visible');transitioning=false;lenis.start()},100)
   },270)
  }
  const click=e=>{
   const a=e.target.closest?.('a[href^="#"]')
   if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
   const id=a.getAttribute('href').slice(1),el=document.getElementById(id)
   if(!el)return
   e.preventDefault();resetTransition()
   if(a.closest('.site-header nav')&&(id==='configure'||id==='purchase')){direct(el);return}
   if(id==='engineering'){
    const performance=document.getElementById('performance')
    // A single eased scroll, with the second section only a passing marker.
    const distance=el.getBoundingClientRect().top
    const duration=engineeringDuration(performance?.getBoundingClientRect().top||0,distance)
    scrollToSlow(el,duration)
    return
   }
   scrollToSlow(el,id==='performance'?HERO_EXIT_SECONDS:2.6)
  }
  document.addEventListener('click',click)
  return()=>{document.removeEventListener('click',click);resetTransition();curtain.remove();cancelAnimationFrame(raf);lenis.destroy();if(smoothScroller===lenis)smoothScroller=null}
 },[])
}
function useNear(ref,margin='180px'){
 const [near,setNear]=useState(false)
 useEffect(()=>{if(!ref.current)return;const io=new IntersectionObserver(([e])=>setNear(e.isIntersecting),{rootMargin:margin});io.observe(ref.current);return()=>io.disconnect()},[ref,margin])
 return near
}
function Car({car,paint,spin=false,steering=0,wing=0,onReady,motion,story=false,config=false,colorMatchedLights=false}){
 const {scene:source}=useGLTF(car.url)
 const {scene,rests,paintMaterials,materials,tailMaterials,lamps,headMaterials,frontLamps}=useMemo(()=>{
  const scene=cloneSkeleton(source),rests=[],materials=new Map(),paintMaterials=[],tailMaterials=[],headMaterials=[],bins=new Map(),frontBins=new Map(),rules=TAIL_LIGHTS[car.id],headRules=HEAD_LIGHTS[car.id]
  scene.updateMatrixWorld(true)
  const v=new THREE.Vector3()
  scene.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true
   const local=m=>{if(!materials.has(m)){
    const c=m.clone();materials.set(m,c)
    if(paintMaterial(car.id,c.name))paintMaterials.push({m:c,base:c.color.clone(),map:c.map,metalness:c.metalness,roughness:c.roughness,clearcoat:c.clearcoat,clearcoatRoughness:c.clearcoatRoughness})
    if(rules?.[c.name])tailMaterials.push({m:c,rule:rules[c.name],base:c.color.clone(),emissive:c.emissive?.clone(),intensity:c.emissiveIntensity})
    if(headRules?.[c.name])headMaterials.push({m:c,rule:headRules[c.name],base:c.color.clone(),map:c.map,emissive:c.emissive?.clone(),intensity:c.emissiveIntensity})
   }return materials.get(m)}
   const sourceMats=Array.isArray(o.material)?o.material:[o.material]
   if((story&&sourceMats.some(m=>rules?.[m.name]?.halo))||sourceMats.some(m=>headRules?.[m.name]?.halo)){
    const a=o.geometry.attributes.position
    for(let i=0;i<a.count;i++){
     o.getVertexPosition(i,v);v.applyMatrix4(o.matrixWorld)
     const isFront=v.z>1.15&&sourceMats.some(m=>headRules?.[m.name]?.halo),isRear=story&&v.z<-.95&&sourceMats.some(m=>rules?.[m.name]?.halo)
     if(!isFront&&!isRear)continue
     const map=isFront?frontBins:bins,key=Math.floor(v.x/.23)+','+Math.floor(v.y/.12)
     const b=map.get(key)||{sum:new THREE.Vector3(),n:0};b.sum.add(v);b.n++;map.set(key,b)
    }
   }
   o.material=Array.isArray(o.material)?o.material.map(local):local(o.material)
  }if(o.name.startsWith('Bone_'))rests.push({o,name:o.name,q:o.quaternion.clone()})})
  const lamps=[...bins.values()].filter(b=>b.n>=3).map(b=>b.sum.multiplyScalar(1/b.n).add(new THREE.Vector3(0,0,-.025)).toArray())
  const frontLamps=[...frontBins.values()].filter(b=>b.n>=3).map(b=>b.sum.multiplyScalar(1/b.n).add(new THREE.Vector3(0,0,.025)).toArray())
  return {scene,rests,paintMaterials,materials,tailMaterials,lamps,headMaterials,frontLamps}
 },[source,car.id,story])
 const phase=useRef(0),targetColor=useMemo(()=>new THREE.Color(paint),[paint]),q=useMemo(()=>new THREE.Quaternion(),[]),aux=useMemo(()=>new THREE.Quaternion(),[]),brake=useRef(0),headlight=useRef(story?0:1)
 const red=useMemo(()=>new THREE.Color('#8f0010'),[]),emission=useMemo(()=>new THREE.Color('#bd000c'),[]),whiteLight=useMemo(()=>new THREE.Color('#edf6ff'),[]),warmLight=useMemo(()=>new THREE.Color('#fff1d4'),[]),trimColor=useMemo(()=>new THREE.Color('#111114'),[])
 const warmLamp=warmRedHeadlight(car.id,paint,colorMatchedLights),darkBMW=car.id==='bmw'&&paint===BMW_RED
 useEffect(()=>{onReady?.();return()=>{for(const mat of materials.values())mat.dispose()}},[materials,onReady])
 useFrame((_,dt)=>{
  const k=1-Math.exp(-dt*8.5)
  for(const {m,base,map,metalness,roughness,clearcoat,clearcoatRoughness} of paintMaterials){
   const orig=car.id!=='porsche'&&paint===car.paint
   const nextMap=orig?map:null
   if(m.map!==nextMap){m.map=nextMap;m.needsUpdate=true}
   const trim=blackTrim(car.id,m.name)
   m.color.lerp(orig?base:trim?trimColor:targetColor,k)
   m.metalness=THREE.MathUtils.lerp(m.metalness,orig?metalness:darkBMW?.10:trim?.15:car.id==='bmw'?.23:.36,k)
   m.roughness=THREE.MathUtils.lerp(m.roughness,orig?roughness:darkBMW?.43:trim?.38:car.id==='bmw'?.31:.25,k)
   if(clearcoat!==undefined){m.clearcoat=THREE.MathUtils.lerp(m.clearcoat,darkBMW?.12:clearcoat,k);m.clearcoatRoughness=THREE.MathUtils.lerp(m.clearcoatRoughness,darkBMW?.38:clearcoatRoughness,k)}
  }
  if(motion)phase.current=motion.current.roll/CONFIG_WHEEL_RADIUS;else if(spin)phase.current+=dt*3.1
  const steer=motion?motion.current.steer:steering
  if(motion&&!config){
   brake.current=THREE.MathUtils.lerp(brake.current,motion.current.brake||0,1-Math.exp(-dt*16))
   for(const {m,rule,base,emissive,intensity} of tailMaterials){
    const b=brake.current
    m.color.lerpColors(base,red,b*.78);if(m.emissive&&emissive)m.emissive.lerpColors(emissive,emission,b)
    m.emissiveIntensity=smooth(Math.min(intensity??.1,.16),rule.power,b)
   }
  }
  headlight.current=THREE.MathUtils.lerp(headlight.current,story?(motion?.current.headlight||0):1,1-Math.exp(-dt*15))
  for(const {m,rule,base,map,emissive,intensity} of headMaterials){
   const a=headlight.current,tint=warmLamp?warmLight:whiteLight
   if(m.emissive&&emissive)m.emissive.lerpColors(emissive,tint,a)
   m.emissiveIntensity=smooth(Math.min(intensity??.08,.08),rule.power,a)
   if(car.id==='bmw'&&m.name==='Material_161'){const nextMap=warmLamp?null:map;if(m.map!==nextMap){m.map=nextMap;m.needsUpdate=true}m.color.lerp(warmLamp?warmLight:base,k)}
  }
  for(const {o,name,q:rest} of rests){
   q.copy(rest);const front=name.endsWith('_LF')||name.endsWith('_RF')
   if(/Wheel_|Disc_|Caliper_/.test(name)){if(front)q.premultiply(aux.setFromAxisAngle(AY,steer*Math.PI/180));if(!name.includes('Caliper'))q.multiply(aux.setFromAxisAngle(AX,motion&&car.wheelRadii?motion.current.roll/car.wheelRadii[front?0:1]:phase.current))}
   if(name==='Bone_SteeringWheel')q.multiply(aux.setFromAxisAngle(AY,-steer*.035))
   if(name==='Bone_RearWing')q.multiply(aux.setFromAxisAngle(AX,wing*.20))
   o.quaternion.slerp(q,config&&name==='Bone_RearWing'?k:motion?1:k);o.updateMatrix()
  }
 })
 return <group position={[0,.013,0]}><primitive object={scene} dispose={null}/>{story&&<RearGlow lamps={lamps} brake={brake}/>}<FrontGlow lamps={frontLamps} strength={headlight} warm={warmLamp}/></group>
}
// The mirror uses the standard Three.js reflected camera, not a blurred PBR
// approximation. The projected image is blended onto the floor at high opacity.
const MIRROR_SHADER={
 name:'StudioSoftMirror',
 uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},strength:{value:.52}},
 vertexShader:`uniform mat4 textureMatrix; varying vec4 reflectionUV; varying vec2 groundUV;
 void main(){groundUV=uv;reflectionUV=textureMatrix*vec4(position,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float strength;varying vec4 reflectionUV;varying vec2 groundUV;
 void main(){vec2 uv=reflectionUV.xy/reflectionUV.w;float haze=1.0-smoothstep(.06,.40,uv.y);
 vec2 blur=vec2(.0009,.0016)*(1.0+4.0*haze);
 vec4 image=texture2D(tDiffuse,uv)*.40;
 image+=texture2D(tDiffuse,uv+vec2(blur.x,0.0))*.15;
 image+=texture2D(tDiffuse,uv-vec2(blur.x,0.0))*.15;
 image+=texture2D(tDiffuse,uv+vec2(0.0,blur.y))*.15;
 image+=texture2D(tDiffuse,uv-vec2(0.0,blur.y))*.15;
 float edge=1.0-smoothstep(.40,.50,length(groundUV-.5));
 float falloff=mix(.06,1.0,smoothstep(.02,.37,uv.y));
 float alpha=clamp(image.a,0.0,1.0)*strength*edge*falloff;
 gl_FragColor=vec4(image.rgb,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
}
function MirrorFloor({strength=.52}){
 const obj=useMemo(()=>{
  const floor=new Reflector(new THREE.PlaneGeometry(100,100),{textureWidth:768,textureHeight:512,clipBias:.0005,multisample:0,shader:MIRROR_SHADER})
  floor.rotation.x=-Math.PI/2;floor.position.y=-.005;floor.material.transparent=true;floor.material.depthWrite=false;floor.material.uniforms.strength.value=strength;floor.renderOrder=0;return floor
 },[strength])
 useEffect(()=>()=>{obj.geometry.dispose();obj.dispose()},[obj])
 return <primitive object={obj}/>
}
function ContactShadow({dark,car}){
 // Top-down silhouette baked from each supplied GLB's actual triangles.
 // Fully transparent padding prevents the old square/decal edge.
 const texture=useTexture(shadowURL(car))
 return <mesh position={[0,.012,0]} rotation={[-Math.PI/2,0,0]} renderOrder={3}><planeGeometry args={[4.2,7.2]}/><meshBasicMaterial map={texture} transparent opacity={dark?.82:1} depthWrite={false} toneMapped={false}/></mesh>
}
function MovingVehicle({car,switching,onExit,mode,paint,progress,spin,steering,wing,onReady,motion,intro,introStart=true,onIntro,detail,entry,entryVisible,colorMatchedLights=false}){
 const group=useRef(null),body=useRef(null),{invalidate}=useThree(),warm=useRef(0),lastIntro=useRef(-1),parkBrake=useRef({armed:true,time:PARK_BRAKE_DURATION}),swapTime=useRef(0),exitSent=useRef(false)
 useFrame((_,dt)=>{
  const p=clamp(progress?.current??0)
  let pose={travel:0,roll:0,steer:steering||0}
  if(mode==='config'){const distance=configTravel(motion.current.roll||0,dt,spin);pose={...pose,steer:smooth(motion.current.pose?motion.current.steer:steering||0,steering||0,1-Math.exp(-Math.min(dt,.1)*7)),roll:distance,floor:distance,roadAlpha:1}}
  if(mode==='hero'){
   // Render-clock timeline: capped simulation delta prevents a blocked GPU
   // or background-tab resume from teleporting the car past the entrance.
   if(warm.current<2){warm.current++;invalidate();if(warm.current===2)onReady?.();return}
   if(!introStart)return
   if(intro.current<HERO_INTRO_END){
    intro.current=reduced()?HERO_INTRO_END:Math.min(HERO_INTRO_END,intro.current+Math.min(Math.max(dt,0),.12))
    invalidate()
   }
   if(intro.current!==lastIntro.current){lastIntro.current=intro.current;onIntro?.(heroIntro(intro.current),intro.current>=HERO_INTRO_END)}
   pose=heroPose(intro.current,p)
   if(switching){swapTime.current=Math.min(1,swapTime.current+Math.min(dt,.12)/1.10);const exit=11*swapTime.current**2;pose.travel+=exit;pose.roll+=exit;invalidate();if(swapTime.current===1&&!exitSent.current){exitSent.current=true;queueMicrotask(()=>onExit?.())}}
  }
  if(mode==='story'){
   // The arrival is time-driven; at the section top it runs without scrolling.
   if(entryVisible&&entry.current<STORY_ENTRY_END){
    entry.current=reduced()||p>.20?STORY_ENTRY_END:Math.min(STORY_ENTRY_END,entry.current+Math.min(Math.max(dt,0),.12))
    if(entry.current===STORY_ENTRY_END)document.getElementById('engineering')?.setAttribute('data-entry-complete','true')
    invalidate()
   }
   pose=drivePose(p,storyEntry(entry.current))
   // A one-shot suspension settle at the exact parked threshold; no pitch or wheel lift.
   const stop=parkBrake.current
   if(p<.86){stop.armed=true;stop.time=PARK_BRAKE_DURATION}
   if(p>=STORY_PARK&&stop.armed&&entry.current>=STORY_ENTRY_END){
    stop.armed=false;stop.time=reduced()?PARK_BRAKE_DURATION:0
   }
   if(stop.time<PARK_BRAKE_DURATION){
    stop.time=Math.min(PARK_BRAKE_DURATION,stop.time+Math.min(Math.max(dt,0),.12))
    pose.compression=parkBrakeCompression(stop.time)
    invalidate()
   }
  }
  motion.current.pose=pose
  motion.current.travel=pose.travel;motion.current.roll=pose.roll;motion.current.steer=pose.steer
  motion.current.floor=pose.floor||0;motion.current.roadAlpha=pose.roadAlpha||0;motion.current.brake=detail==='tail'?1:pose.brake||0;motion.current.headlight=pose.headlight||0
  if(group.current){group.current.position.set(pose.slide||0,0,pose.travel);group.current.rotation.y=pose.yaw||0}if(body.current){body.current.rotation.x=0;body.current.position.y=0;body.current.scale.y=1-(pose.compression||0)}
 },-3)
 return <group ref={group} position={[0,0,mode==='hero'?-HERO_START:mode==='story'?-8.8:0]}><group ref={body}><Car car={car} story={mode==='story'} paint={paint} spin={spin} steering={steering} wing={wing} onReady={mode==='hero'?undefined:onReady} motion={motion} config={mode==='config'} colorMatchedLights={colorMatchedLights}/></group><ContactShadow car={car} dark={mode==='story'}/></group>
}
function DriveSurface({motion,detail}){
 const material=useMemo(()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
  uniforms:{roadTravel:{value:0},visibility:{value:0}},
  vertexShader:`varying vec2 ground;void main(){ground=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 ground;uniform float roadTravel;uniform float visibility;
   void main(){vec2 p=vec2(ground.x,-ground.y);float z=p.y+roadTravel;
   float dash=1.-smoothstep(.24,.31,abs(mod(z+1.6,3.2)-1.6));
   float rails=1.-smoothstep(.034,.061,abs(abs(p.x)-1.95));
   float seams=(1.-smoothstep(.012,.029,abs(mod(z+3.,6.)-3.)))*.15;
   float fade=1.-smoothstep(5.,15.,length(p));
   gl_FragColor=vec4(.62,.66,.69,(rails*dash*.55+seams)*fade*visibility);}`
 }),[])
 useEffect(()=>()=>material.dispose(),[material])
 useFrame(()=>{material.uniforms.roadTravel.value=motion.current.floor||0;material.uniforms.visibility.value=detail?0:motion.current.roadAlpha||0},-1)
 return <mesh rotation={[-Math.PI/2,0,0]} position={[0,.008,0]} renderOrder={1}><planeGeometry args={[38,38]}/><primitive object={material} attach="material"/></mesh>
}
function ConfigRoad({motion}){
 const group=useRef(null),marks=useRef(null),initialized=useRef(false)
 const count=30
 useFrame(()=>{
  if(!group.current||!marks.current)return
  if(!initialized.current){
   const dummy=new THREE.Object3D()
   dummy.rotation.x=-Math.PI/2
   for(let i=0;i<count;i++){
    dummy.position.set(i%2===0?-1.95:1.95,0,(Math.floor(i/2)-7)*CONFIG_ROAD_REPEAT)
    dummy.updateMatrix();marks.current.setMatrixAt(i,dummy.matrix)
   }
   marks.current.instanceMatrix.needsUpdate=true;initialized.current=true
  }
  // Car moves toward its nose (+Z), so the road moves toward its tail (-Z).
  // Every stripe repeats exactly at the same spacing to avoid a visible wrap.
  group.current.position.z=configRoadOffset(motion.current.roll||0)
 },-1)
 return <group ref={group} position={[0,.009,0]}>
  <instancedMesh ref={marks} args={[undefined,undefined,count]} frustumCulled={false} renderOrder={1}>
   <planeGeometry args={[.12,.78]}/>
   <meshBasicMaterial color="#a7adb2" transparent opacity={.53} toneMapped={false} depthWrite={false}/>
  </instancedMesh>
 </group>
}
function RearGlow({lamps,brake}){
 const sprites=useRef([]),lights=useRef([])
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,10,22,.7)');g.addColorStop(.22,'rgba(204,0,12,.28)');g.addColorStop(1,'rgba(110,0,5,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)},[])
 const lightCenters=useMemo(()=>[-1,1].map(side=>{const ps=lamps.filter(p=>p[0]*side>=0);return ps.length?ps.reduce((v,p)=>v.map((n,i)=>n+p[i]/ps.length),[0,0,0]):null}).filter(Boolean),[lamps])
 useEffect(()=>()=>texture.dispose(),[texture])
 useFrame(()=>{const b=brake.current;for(const s of sprites.current)if(s)s.material.opacity=b*.62;for(const l of lights.current)if(l)l.intensity=b*1.3})
 return <>{lamps.map((p,i)=><sprite key={i} ref={o=>{sprites.current[i]=o}} position={p} scale={[.23,.23,1]}><spriteMaterial map={texture} transparent depthWrite={false} opacity={0} toneMapped={false} blending={THREE.AdditiveBlending}/></sprite>)}{lightCenters.map((p,i)=><pointLight key={i} ref={o=>{lights.current[i]=o}} position={[p[0],p[1],p[2]-.10]} color="#a00012" distance={1.5} decay={2} intensity={0}/>)}</>
}
function FrontGlow({lamps,strength,warm=false}){
 const sprites=useRef([]),lights=useRef([])
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(235,248,255,.86)');g.addColorStop(.23,'rgba(185,219,255,.22)');g.addColorStop(1,'rgba(160,195,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)},[])
 const centers=useMemo(()=>[-1,1].map(side=>{const ps=lamps.filter(p=>p[0]*side>0);return ps.length?ps.reduce((v,p)=>v.map((n,i)=>n+p[i]/ps.length),[0,0,0]):null}).filter(Boolean),[lamps])
 useEffect(()=>()=>texture.dispose(),[texture])
 useFrame(()=>{for(const s of sprites.current)if(s)s.material.opacity=strength.current*.65;for(const l of lights.current)if(l)l.intensity=strength.current*2.1})
 return <>{lamps.map((p,i)=><sprite key={i} ref={o=>{sprites.current[i]=o}} position={p} scale={[.22,.22,1]}><spriteMaterial map={texture} color={warm?"#ffe4bf":"#ffffff"} transparent depthWrite={false} opacity={0} toneMapped={false} blending={THREE.AdditiveBlending}/></sprite>)}{centers.map((p,i)=><pointLight key={i} ref={o=>{lights.current[i]=o}} position={[p[0],p[1],p[2]+.19]} color={warm?"#fff0d2":"#dcecff"} distance={4.5} decay={2} intensity={0}/>)}</>
}
function RigCamera({car,mode,angle=0,zoom=1,drag=0,dragPitch=0,progress,detail,motion}){
 const {camera,size}=useThree()
 const initialized=useRef(false),pos=useMemo(()=>new THREE.Vector3(),[]),target=useMemo(()=>new THREE.Vector3(),[]),look=useMemo(()=>new THREE.Vector3(),[])
 const lens=useRef(18),shotPos=useMemo(()=>new THREE.Vector3(),[]),shotTarget=useMemo(()=>new THREE.Vector3(),[])
 useFrame((_,dt)=>{
  const aspect=size.width/size.height,mobile=aspect<1.05,p=clamp(progress?.current??0)
  let a=angle+drag,h=1.65,span=7.8,focus=[0,.90,0],d=14
  if(mode==='hero'){a=p>.002?0:drag;h=1.65;span=mobile?6.65:8.35;focus=[0,mobile?.66:.87,0];if(car.id==='lambo'){h=1.48;focus[1]=mobile?.61:.80}if(car.id==='bmw'){h=1.77;focus[1]=mobile?.72:.92}}
  if(mode==='hero'&&p<=.002)h=THREE.MathUtils.clamp(h+dragPitch,.95,5.2)
  if(mode==='config'){h=2.0;span=mobile?6.3:7.25;focus=[0,.52,0]}
  if(mode==='story'){
   const pose=motion.current.pose||drivePose(p);a=pose.angle;h=smooth(1.42,1.08,pose.park);span=mobile?6.5:smooth(7.65,7.25,pose.park)
   focus=[pose.driftX*pose.follow,mobile?.56:.72,pose.driftZ*pose.follow]
  }
  const vertical=Math.max(mode==='story'?2.7:2.85,span/aspect)/zoom
  let fov=THREE.MathUtils.radToDeg(2*Math.atan(vertical/(2*d)))
  pos.set(Math.cos(a)*d+focus[0],h,Math.sin(a)*d+focus[2]);target.set(...focus)
  if(mode==='story'){
   const pose=motion.current.pose||drivePose(p)
   // Polar tracking avoids cutting through the car during the full 360° turn.
   const tyre=pose.rearWheelBlend
   const rearPos=[smooth(-1.28,mobile?3.45:2.85,tyre),smooth(.87,.59,tyre),smooth(mobile?-5.25:-4.25,-2.24,tyre)]
   const rearAt=[smooth(0,.785,tyre),smooth(.70,.35,tyre),smooth(-1.83,-1.20,tyre)]
   const rearFov=smooth(mobile?44:40,mobile?38:31,tyre)
   const shots=[
    [pose.rearShot,rearPos,rearAt,rearFov,true],
    [pose.frontShot,[-1.15,.72,mobile?5.2:4.35],[0,.62,1.35],mobile?45:39],
    [pose.wheelShot,[-3.9,.62,1.85],[-.81,.38,1.12],mobile?44:32]
   ]
   for(const [shot,position,at,shotFov,rearPass] of shots)if(shot>0){
    shotPos.set(...position).applyAxisAngle(AY,pose.yaw);shotTarget.set(...at).applyAxisAngle(AY,pose.yaw)
    const theta=Math.atan2(shotPos.z,shotPos.x)
    // The rear pass uses an unwrapped relative angle to avoid a 360° branch-cut jump.
    const delta=rearPass?Math.atan2(position[2],position[0])-pose.yaw+Math.PI*2-a:Math.atan2(Math.sin(theta-a),Math.cos(theta-a))
    const angle=a+delta*shot,radius=smooth(d,Math.hypot(shotPos.x,shotPos.z),shot)
    pos.set(Math.cos(angle)*radius+smooth(focus[0],pose.driftX,shot),smooth(h,shotPos.y,shot),Math.sin(angle)*radius+smooth(focus[2],pose.driftZ,shot))
    shotTarget.x+=pose.driftX;shotTarget.z+=pose.driftZ;target.lerp(shotTarget,shot);fov=smooth(fov,shotFov,shot)
   }
  }
  if(mode==='story'&&detail&&p>=STORY_PARK){
   const view=detailView(car,detail),base=drivePose(p).travel
   pos.set(view.position[0],view.position[1],view.position[2]+base)
   target.set(view.target[0],view.target[1],view.target[2]+base);fov=view.fov
  }
  const k=(!initialized.current||reduced())?1:1-Math.exp(-Math.min(dt,.055)*4.7)
  camera.position.lerp(pos,k);look.lerp(target,k);lens.current=smooth(lens.current,fov,k);camera.lookAt(look);camera.fov=lens.current;camera.near=.025;camera.far=180;camera.updateProjectionMatrix();initialized.current=true
 },-2)
 return null
}
function FrameScheduler({active,spin,signature}){
 const {invalidate}=useThree();const deadline=useRef(0)
 useEffect(()=>{if(active){deadline.current=performance.now()+1550;invalidate()}},[active,signature,spin,invalidate])
 useFrame(()=>{if(active&&(spin||performance.now()<deadline.current))invalidate()})
 return null
}
function Scene({car,switching=false,onExit,mode,paint,angle,zoom,drag,dragPitch,spin,steering,wing,onReady,progress,progressValue=0,detail=null,intro,introStart=true,onIntro,active=true,entry,entryVisible=false,colorMatchedLights=false}){
 const motion=useRef({travel:0,roll:0,steer:0})
 const dark=mode==='story'
 return <Canvas frameloop={active?(mode==='config'&&spin?'always':'demand'):'never'} dpr={[1,1.15]} gl={{antialias:true,alpha:true,powerPreference:'high-performance'}} camera={{position:[14,1.5,0],fov:16,near:.1,far:100}} onCreated={({gl})=>{gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=dark?1.22:1.1;gl.setClearColor(0xffffff,0)}}>
  <FrameScheduler active={active} spin={spin} signature={[paint,angle,zoom,drag,dragPitch,steering,wing,progressValue,detail,entryVisible,switching,introStart].join('|')}/>
  <RigCamera car={car} mode={mode} angle={angle} zoom={zoom} drag={drag} dragPitch={dragPitch} progress={progress} detail={detail} motion={motion}/>
  <ambientLight intensity={dark?.35:.7}/>
  <directionalLight position={[5,7,3]} intensity={dark?2.5:1.8}/>
  <Environment resolution={128}>
   <Lightformer form="rect" intensity={3.8} position={[0,5,0]} rotation={[Math.PI/2,0,0]} scale={[7,4,1]}/>
   <Lightformer form="rect" intensity={2.7} position={[4,2,1]} rotation={[0,Math.PI/2,0]} scale={[5,2,1]}/>
   <Lightformer form="rect" intensity={dark?3:1.9} position={[-4,2,-2]} rotation={[0,-Math.PI/2,0]} scale={[6,2,1]}/>
   <Lightformer form="rect" intensity={2.1} position={[0,2,-5]} scale={[5,2,1]}/>
   <Lightformer form="rect" intensity={2.1} position={[0,2,5]} rotation={[0,Math.PI,0]} scale={[5,2,1]}/>
  </Environment>
  <Suspense fallback={null}>
   <MovingVehicle key={car.id} car={car} switching={switching} onExit={onExit} mode={mode} paint={paint} progress={progress} spin={spin} steering={steering} wing={wing} onReady={onReady} motion={motion} intro={intro} introStart={introStart} onIntro={onIntro} detail={detail} entry={entry} entryVisible={entryVisible} colorMatchedLights={colorMatchedLights}/>
   {mode==='story'&&<DriveSurface motion={motion} detail={detail}/>}
   {mode==='config'&&<ConfigRoad motion={motion}/>}
   {!DETAIL_VIEWS[detail]?.inside&&<MirrorFloor strength={dark?.40: .57}/>}
  </Suspense>
 </Canvas>
}
function Arrow({down=false}){return <span aria-hidden="true" className={down?'arrow down':'arrow'}>{down?'↓':'↗'}</span>}
function DragCanvas({children,onDrag,drag,reset,pitch=0,onPitch}){const pointer=useRef(null);return <div className="drag-canvas" onPointerDown={e=>{if(e.target.tagName!=='CANVAS'||e.button!==0)return;pointer.current={x:e.clientX,y:e.clientY,drag,pitch};e.target.setPointerCapture?.(e.pointerId)}} onPointerMove={e=>{if(pointer.current){onDrag(pointer.current.drag+(e.clientX-pointer.current.x)*.008);onPitch?.(THREE.MathUtils.clamp(pointer.current.pitch+(pointer.current.y-e.clientY)*.013,-.7,3.5))}}} onPointerUp={()=>pointer.current=null} onPointerCancel={()=>pointer.current=null} onDoubleClick={reset}>{children}</div>}
function Reveal({children,className=''}){const ref=useRef(null);useEffect(()=>{const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){ref.current?.classList.add('shown');io.disconnect()}},{threshold:.11});io.observe(ref.current);return()=>io.disconnect()},[]);return <div ref={ref} className={'reveal '+className}>{children}</div>}
function Metric({value,unit,label,decimals=0}){const ref=useRef(null),[num,setNum]=useState(value);useEffect(()=>{let raf;const io=new IntersectionObserver(([e])=>{if(!e.isIntersecting)return;io.disconnect();if(reduced())return;let start=performance.now();function tick(now){const t=clamp((now-start)/1100);setNum(value*(1-(1-t)**3));if(t<1)raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick)},{threshold:.4});io.observe(ref.current);return()=>{io.disconnect();cancelAnimationFrame(raf)}},[value]);return <div className="metric" ref={ref}><div>{num.toFixed(decimals)}<small>{unit}</small></div><p>{label}</p></div>}
function useScrollProgress(ref){const progress=useRef(0),[percent,setPercent]=useState(0)
 useEffect(()=>{let raf=0,last=-1;const update=()=>{raf=0;const el=ref.current;if(!el)return;const r=el.getBoundingClientRect(),range=Math.max(1,el.offsetHeight-window.innerHeight);const p=clamp(-r.top/range);progress.current=p;const next=Math.round(p*1000)/10;if(next!==last){last=next;setPercent(next)}};const tick=()=>{if(!raf)raf=requestAnimationFrame(update)};update();window.addEventListener('scroll',tick,{passive:true});window.addEventListener('resize',tick);return()=>{window.removeEventListener('scroll',tick);window.removeEventListener('resize',tick);cancelAnimationFrame(raf)}},[ref]);return [progress,percent]}
const HERO_PALETTES={porsche:{paper:'#f5f5f4',glow:'#ffffff',floor:'#dfe2e3'},lambo:{paper:'#17191b',glow:'#373a3e',floor:'#323438'},bmw:{paper:'#dce1e7',glow:'#f8f9fb',floor:'#bbc6d1'}}
function HeroBackground({car,haze=false}){
 const last=useRef(car.id),[previous,setPrevious]=useState(car.id)
 useLayoutEffect(()=>{if(last.current!==car.id){setPrevious(last.current);last.current=car.id}},[car.id])
 const css=id=>{const t=HERO_PALETTES[id];return haze?`linear-gradient(transparent 0%,${t.paper}33 25%,${t.paper} 100%)`:`linear-gradient(180deg,transparent 50%,${t.floor}55 75%,${t.paper} 100%),radial-gradient(ellipse at 50% 35%,${t.glow},${t.paper} 76%)`}
 return <div aria-hidden="true" className={haze?'hero-palette-haze':'hero-palette-backdrop'}><div className="hero-palette-base" style={{background:css(previous)}}/><div className="hero-palette-in" key={car.id} style={{background:css(car.id)}}/></div>
}
function Hero({car,onQuote,onSelect,switching,onExit,pending,first,onLoaded}){
 const ref=useRef(null),section=useRef(null),active=useNear(ref,'0px'),[readyId,setReadyId]=useState(null),[screen,setScreen]=useState(!first),[drag,setDrag]=useState(0),[pitch,setPitch]=useState(0),[progress,percent]=useScrollProgress(ref)
 const intro=useMemo(()=>({current:0}),[car.id]),ready=readyId===car.id
 const onReady=useCallback(()=>{setReadyId(car.id);onLoaded(car.id)},[onLoaded,car.id])
 useEffect(()=>{setDrag(0);setPitch(0);section.current?.removeAttribute('data-intro-complete')},[car.id])
 useEffect(()=>{if(!first){setScreen(true);return}const elapsed=performance.now()-(window.__apexBootStart??0);const timer=setTimeout(()=>setScreen(true),Math.max(0,1800-elapsed));return()=>clearTimeout(timer)},[first])
 const onIntro=useCallback((pose,done)=>{if(done&&section.current)section.current.dataset.introComplete='true'},[])
 return <div className="hero-scroll" ref={ref} id="top"><section ref={section} className={'hero '+(screen?'hero-ready':'')+(percent>.2?' is-exiting':'')+(switching?' is-switching':'')} style={{'--exit':percent/100}}>
  <header className="site-header"><a className="wordmark apex-wordmark" href="#top" aria-label="APEX Motor Club home">APEX<span>MOTOR CLUB</span></a><nav><a href="#engineering">Engineering</a><a href="#configure">Configure</a><a href="#purchase">Ownership</a></nav><button className="header-cta" onClick={onQuote}>Enquire <Arrow/></button></header>
  <div className="hero-type" key={car.id}><span className="hero-eyebrow car-marque"><img src={car.logo} alt={car.brand+' logo'}/><span>{car.brand} / {car.edition}</span></span><div className={'giant giant-'+car.id}>{car.word}</div></div>
  <HeroBackground car={car}/>
  {!ready&&screen&&<div className="initial-model-status" role="status">Loading live 3D…</div>}
  <div className="hero-canvas"><DragCanvas drag={drag} onDrag={setDrag} pitch={pitch} onPitch={setPitch} reset={()=>{setDrag(0);setPitch(0)}}><Scene car={car} switching={switching} onExit={onExit} mode="hero" paint={car.paint} angle={0} drag={drag} dragPitch={pitch} onReady={onReady} progress={progress} progressValue={percent} intro={intro} introStart={screen} onIntro={onIntro} active={active||!ready}/></DragCanvas></div>
  <HeroBackground car={car} haze/>
  <div className="hero-bottom"><div className="hero-copy"><span className="eyebrow">THE APEX COLLECTION</span><h1>{car.heading}</h1><p>{car.brand} {car.model} · Discover the road to ownership.</p></div><div className="hero-action"><a className="btn solid" href="#configure">Explore {car.model} <Arrow/></a><span className="drag-hint">← DRAG TO ORBIT CAMERA →</span></div></div>
  <div className="fleet-selector" aria-label="Choose a car">{FLEET.map((c,i)=><button key={c.id} disabled={!ready||switching||pending!==null} aria-busy={pending===i} aria-pressed={car.id===c.id} onClick={()=>onSelect(i)}><img src={c.thumb} alt=""/><span>{c.brand}</span><strong>{c.model}</strong>{pending===i&&<i className="card-loading" aria-label="Loading car"/>}</button>)}</div>
  <a href="#performance" className="scroll-link" aria-label="Discover performance"><Arrow down/></a>
 </section></div>
}
function Performance({car}){return <section id="performance" className="performance"><Reveal className="perf-head"><span className="eyebrow">PERFORMANCE BY DESIGN</span><h2>Less compromise.<br/>More <em>feeling.</em></h2></Reveal><div className="metrics">{car.traits.map(([val,unit,label])=>car.id==='porsche'?<Metric key={label} value={Number(val)} unit={unit} label={label} decimals={val.includes('.')?1:0}/>:<div key={label} className="metric"><div className="metric-word">{val}<small>{unit}</small></div><p>{label}</p></div>)}</div>{car.id==='porsche'&&<a className="source-link" href="https://www.porsche.com/international/models/911/911-gt3-rs/911-gt3-rs/" target="_blank" rel="noreferrer">Manufacturer specifications ↗</a>}</section>}
function Engineering({car}){
 const chapters=car.id==='porsche'?CHAPTERS:genericChapters(car)
 const ref=useRef(null),sticky=useRef(null),entry=useRef(0),[entryVisible,setEntryVisible]=useState(false),[progress,percent]=useScrollProgress(ref),near=useNear(ref,'1100px'),[mounted,setMounted]=useState(false),[detail,setDetail]=useState(null)
 useEffect(()=>{
  const el=sticky.current;if(!el)return
  const io=new IntersectionObserver(([e])=>{
   if(e.isIntersecting&&e.intersectionRatio>=.62)setEntryVisible(true)
   else if(ref.current?.getBoundingClientRect().top>window.innerHeight*.38){entry.current=0;ref.current?.removeAttribute('data-entry-complete');setEntryVisible(false)}
  },{threshold:[0,.62]})
  io.observe(el);return()=>io.disconnect()
 },[])
 const p=percent/100,parked=p>=STORY_PARK,chapter=storyChapter(p),chapterData=chapters[chapter],wordOpacity=storyTextOpacity(p)
 useEffect(()=>{if(near)setMounted(true)},[near])
 useEffect(()=>{if(!parked)setDetail(null)},[parked])
 const goto=(v)=>{const el=ref.current;if(!el)return;scrollToSlow(el.getBoundingClientRect().top+window.scrollY+(el.offsetHeight-window.innerHeight)*v,2.8)}
 const view=detail?detailView(car,detail):null
 return <section id="engineering" ref={ref} className="engineering-scroll"><div ref={sticky} className={'engineering-sticky '+(parked?'is-parked':'')+(detail?' detail-open':'')}>
  <div className="story-top"><span>THE {car.model.toUpperCase()} IN MOTION</span><span>{parked?'EXPLORE THE DETAILS':String(chapter+1).padStart(2,'0')+' / '+String(chapters.length).padStart(2,'0')}</span></div>
  <div className="drive-words letter-stage" aria-hidden="true" style={{opacity:parked?0:wordOpacity}}><div className={'drive-word letters word-'+chapter} key={chapter}>{Array.from(chapterData.word).map((letter,i)=><span className="letter-clip" key={i}><span className="letter" style={{'--letter':i}}>{letter}</span></span>)}</div></div>
  <div className="park-word" aria-hidden="true">{car.word}</div>
  <div className="story-floor"/>
  <div className="story-canvas">{(mounted||near)&&<Scene car={car} mode="story" paint={car.paint} progress={progress} progressValue={percent} detail={detail} active={near} entry={entry} entryVisible={entryVisible}/>}</div>
  <div className="dark-floor-haze"/>
  {!parked&&<div className="journey-caption" key={chapter}><div className="journey-text" style={{opacity:wordOpacity}}><span className="eyebrow">{chapterData.eyebrow}</span><h2>{chapterData.title}</h2><p>{chapterData.copy}</p></div></div>}
  {parked&&<div className="park-controls">
   <div className="detail-side left"><span>INSPECT</span>{['cockpit','steering','seats','wheels'].map(id=><button key={id} aria-pressed={detail===id} onClick={()=>setDetail(detail===id?null:id)}><span>{detailName(car,id)}</span><b>{detail===id?'−':'+'}</b></button>)}</div>
   <div className="detail-side right"><span>EXTERIOR</span>{['aero','front','tail','exhaust'].map(id=><button key={id} aria-pressed={detail===id} onClick={()=>setDetail(detail===id?null:id)}><span>{detailName(car,id)}</span><b>{detail===id?'−':'+'}</b></button>)}</div>
   <div className="detail-caption" key={detail||'park'}><span className="eyebrow">{detail?'DETAIL VIEW':car.model}</span><h2>{view?(car.id==='porsche'?view.title:detailName(car,detail)):'Precision, parked.'}</h2><p>{view?(car.id==='porsche'?view.copy:'Take a closer look at the '+detailName(car,detail).toLowerCase()+' of the '+car.model+'.'):'Choose a detail to take a closer look, or continue scrolling.'}</p>{detail&&<button className="detail-back" onClick={()=>setDetail(null)}>← Back to full car</button>}</div>
  </div>}
  <div className="story-progress"><div className="track"><i style={{width:percent+'%'}}/></div><div className="story-steps"><button className={!parked&&chapter===0?'active':''} onClick={()=>goto(.03)}>AERODYNAMICS</button><button className={!parked&&chapter===1?'active':''} onClick={()=>goto(.12)}>POWER</button><button className={!parked&&chapter===2?'active':''} onClick={()=>goto(.25)}>PRECISION</button><button className={!parked&&chapter===3?'active':''} onClick={()=>goto(.39)}>BALANCE</button><button className={!parked&&chapter===4?'active':''} onClick={()=>goto(.56)}>DRIFT</button><button className={!parked&&chapter===5?'active':''} onClick={()=>goto(.81)}>APPROACH</button><button className={parked?'active':''} onClick={()=>goto(.94)}>DETAILS</button></div></div>
 </div></section>
}
function detailName(car,id){return car.id!=='porsche'&&id==='aero'?'Rear aero':DETAIL_VIEWS[id].name}
function Configurator({car,paint,setPaint,onQuote}){
 const PAINTS=colorsFor(car)
 const ref=useRef(null),stageRef=useRef(null),near=useNear(ref,'2200px'),visible=useNear(stageRef,'0px'),[mounted,setMounted]=useState(false),[view,setView]=useState(3),[drag,setDrag]=useState(0),[zoom,setZoom]=useState(CONFIG_DEFAULT_ZOOM),[spin,setSpin]=useState(()=>!reduced()),[steering,setSteering]=useState(CONFIG_DEFAULT_STEER),[wing,setWing]=useState(false),[rig,setRig]=useState(false),[ready,setReady]=useState(false),[warming,setWarming]=useState(false),[auto,setAuto]=useState(()=>!reduced())
 const onReady=useCallback(()=>setReady(true),[]),selectView=i=>{setView(i);setDrag(0)}
 useEffect(()=>{if(near&&!mounted){setMounted(true);setWarming(true)}},[near,mounted])
 useEffect(()=>{if(!ready||!warming)return;const t=setTimeout(()=>setWarming(false),850);return()=>clearTimeout(t)},[ready,warming])
 useEffect(()=>{
  if(!auto||!visible||!ready)return
  const timer=setTimeout(()=>setPaint(previous=>PAINTS[(PAINTS.findIndex(p=>p[1]===previous)+1)%PAINTS.length][1]),PAINT_CYCLE_MS)
  return()=>clearTimeout(timer)
 },[auto,visible,ready,paint,setPaint])
 const reset=()=>{selectView(3);setPaint(PAINTS[0][1]);setZoom(CONFIG_DEFAULT_ZOOM);setSpin(!reduced());setSteering(CONFIG_DEFAULT_STEER);setWing(false);setAuto(!reduced())}
 const paintIndex=Math.max(0,PAINTS.findIndex(p=>p[1]===paint)),current=PAINTS[paintIndex]
 return <section id="configure" className="finish-section" ref={ref} style={FINISH_THEMES[paintThemeIndex(car,paintIndex)]}>
  <Reveal className="finish-heading"><div><span className="eyebrow">PERSONAL SPECIFICATION</span><h2>{car.id==='porsche'?'One RS.':car.model+'.'} <em>Many expressions.</em></h2></div><p>Choose your finish. Turn the car, inspect every angle, and make your preferred specification part of your enquiry.</p></Reveal>
  <div className="finish-stage" ref={stageRef}><div className="finish-word" aria-hidden="true">{(car.id==='lambo'&&paintIndex>0?current?.[0].split(' ')[0]:current?.[0].split(' ').at(-1))?.toUpperCase()}</div><div className="finish-floor"/><div className="finish-canvas"><DragCanvas drag={drag} onDrag={setDrag} reset={()=>selectView(3)}>{(mounted||near)&&<Scene car={car} mode="config" colorMatchedLights paint={paint} angle={VIEWS[view][1]} zoom={zoom} drag={drag} spin={spin&&visible} steering={steering} wing={wing?1:0} active={visible||!ready||warming} onReady={onReady}/>}</DragCanvas></div><div className="finish-haze"/><div className="finish-views">{VIEWS.map(([label],i)=><button key={label} className={i===view?'active':''} onClick={()=>selectView(i)}>{label}</button>)}</div><button className="finish-mechanics" aria-expanded={rig} onClick={()=>setRig(!rig)}>Mechanical controls {rig?'−':'+'}</button>{rig&&<div className="finish-panel"><label>Zoom <span>{Math.round(zoom*100)}%</span><input type="range" min=".8" max="1.35" step=".01" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label><label>Steering <span>{steering}°</span><input type="range" min="-25" max="25" value={steering} onChange={e=>setSteering(+e.target.value)}/></label><button onClick={()=>setSpin(!spin)} aria-pressed={spin}>Wheel rotation <span>{spin?'ON':'OFF'}</span></button>{car.wing&&<button onClick={()=>setWing(!wing)} aria-pressed={wing}>Rear wing <span>{wing?'ON':'OFF'}</span></button>}<button onClick={reset}>Reset</button></div>}</div>
  <div className="finish-rail"><div className="finish-paint"><span className="eyebrow">EXTERIOR FINISH</span><strong>{current?.[0]}</strong><button className="finish-auto" aria-pressed={auto} onClick={()=>setAuto(v=>!v)}><span className="finish-switch" aria-hidden="true"><i/></span><span>Auto cycle</span></button></div><div className="finish-swatches" aria-label="Exterior paint choices">{PAINTS.map(([name,c])=><button key={name} style={{'--paint':paintSwatch(car,c)}} className={paint===c?'selected':''} aria-label={name} aria-pressed={paint===c} onClick={()=>{setAuto(false);setPaint(c)}}><span/><small>{name}</small></button>)}</div><button className="btn solid" onClick={()=>{setAuto(false);onQuote()}}>Enquire with this finish <Arrow/></button></div>
  <p className="finish-note">Paint previews are illustrative. Ask the seller to confirm available finishes.</p>
 </section>
}
function Purchase({car,onQuote,paint}){
 const finish=colorsFor(car).find(p=>p[1]===paint)?.[0]
 return <section id="purchase" className="ownership ownership-v2">
  <Reveal className="ownership-intro"><div><span className="eyebrow">THE NEXT MOVE</span><h2>Make it<br/><em>yours.</em></h2></div><p>Discover the specification, request pricing and take the next step towards your preferred car.</p></Reveal>
  <Reveal className="ownership-feature">
   <div className="ownership-image"><span className="ownership-bg-word">{car.word}</span><img className="ownership-car" loading="lazy" decoding="async" src={car.editorial} alt={car.brand+' '+car.model+' original finish'}/>{paint!==car.paint&&<span className="ownership-original">Original finish shown</span>}</div>
   <div className="ownership-info"><div className="ownership-brand"><img src={car.logo} alt={car.brand+' logo'}/><span>{car.brand}</span></div><h3>{car.model}</h3><p>{car.edition}</p><div className="ownership-row"><span>SELECTED FINISH</span><strong>{finish}</strong></div><div className="ownership-row"><span>PRICING</span><strong>{priceFor(car)}</strong></div><a className="btn light full" href={vehicleHref(car)}>View vehicle & pricing <Arrow/></a><button className="ownership-enquire" onClick={onQuote}>Request availability <Arrow/></button></div>
  </Reveal>
  <div className="collection-heading"><h3>The collection</h3><span>Explore all three vehicles</span></div>
  <div className="ownership-collection">{FLEET.map(c=><a key={c.id} href={vehicleHref(c)} className="collection-card"><div className="collection-brand"><img src={c.logo} alt={c.brand+' logo'}/><span>{c.brand}</span><Arrow/></div><img className="collection-car" loading="lazy" decoding="async" src={c.editorial} alt={c.model}/><strong>{c.model}</strong><span className="collection-price">{priceFor(c)}</span></a>)}</div>
 </section>
}
function VehicleDetail({car,paint,onPaint,onQuote}){
 const [drag,setDrag]=useState(0),[zoom,setZoom]=useState(1),[view,setView]=useState(3)
 const finish=colorsFor(car).find(p=>p[1]===paint)?.[0]??car.finish
 return <article className="vehicle-detail">
  <header className="vehicle-header"><a href="#purchase" className="wordmark apex-wordmark">APEX<span>MOTOR CLUB</span></a><a href="#purchase" className="vehicle-back">← Back to collection</a><button className="header-cta" onClick={onQuote}>Enquire <Arrow/></button></header>
  <div className="vehicle-detail-grid">
   <section className="vehicle-stage"><div className="vehicle-stage-title"><img src={car.logo} alt={car.brand+' logo'}/><span>{car.brand} / {car.edition}</span></div><div className="vehicle-bg-word" aria-hidden="true">{car.word}</div><div className="vehicle-canvas"><DragCanvas drag={drag} onDrag={setDrag} reset={()=>setDrag(0)}><Scene car={car} mode="config" paint={paint} angle={VIEWS[view][1]} zoom={zoom} drag={drag} spin={false} steering={0} wing={0} active/></DragCanvas></div><div className="vehicle-view-controls"><div className="finish-views">{VIEWS.map(([label],i)=><button key={label} className={i===view?'active':''} onClick={()=>{setView(i);setDrag(0)}}>{label}</button>)}</div><label>Zoom <input type="range" min=".85" max="1.25" step=".01" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label></div></section>
   <section className="vehicle-summary"><span className="eyebrow">{car.brand} / {car.edition}</span><h1>{car.model}</h1><span className="vehicle-price-label">PRICE</span><strong className="vehicle-price">{priceFor(car)}</strong><p className="vehicle-price-copy">{car.price==null?'Request a current quote, confirmed stock and delivery details from the seller.':'Confirm final pricing, availability and delivery with the seller.'}</p>
    <div className="vehicle-finish"><span className="eyebrow">EXTERIOR FINISH</span><div className="vehicle-swatches">{colorsFor(car).map(([name,c])=><button key={name} title={name} aria-label={name} aria-pressed={paint===c} className={paint===c?'selected':''} onClick={()=>onPaint(c)} style={{'--paint':paintSwatch(car,c)}}><i/><span>{name}</span></button>)}</div></div><div className="vehicle-facts"><div><span>Exterior finish</span><strong><i style={{background:paintSwatch(car,paint)}}/>{finish}</strong></div><div><span>Specification</span><strong>{car.edition}</strong></div><div><span>Availability</span><strong>Confirm with seller</strong></div></div>
    <button className="btn solid full" onClick={onQuote}>Request price & availability <Arrow/></button><a className="vehicle-back-link" href="#purchase">← Explore other vehicles</a>
   </section>
  </div>
  <section className="vehicle-specs"><div className="vehicle-spec-title"><span className="eyebrow">SPECIFICATION</span><h2>Know your car.</h2></div><div className="vehicle-spec-grid">{car.traits.map(([v,u,l])=><div key={l}><span>{l}</span><strong>{v} <small>{u}</small></strong></div>)}</div><div className="vehicle-details-note">Visual configuration is illustrative. Exact vehicle specification, price and availability must be confirmed by the seller.</div></section>
  <div className="vehicle-other"><h2>More from APEX.</h2><div className="ownership-collection">{FLEET.filter(c=>c.id!==car.id).map(c=><a key={c.id} className="collection-card" href={vehicleHref(c)}><div className="collection-brand"><img src={c.logo} alt={c.brand+' logo'}/><span>{c.brand}</span><Arrow/></div><img className="collection-car" loading="lazy" decoding="async" src={c.editorial} alt={c.model}/><strong>{c.model}</strong><span>{priceFor(c)}</span></a>)}</div></div>
 </article>
}
function Inquiry({car,open,onClose,paint}){
 const PAINTS=colorsFor(car)
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[phone,setPhone]=useState(''),[message,setMessage]=useState(''),[saved,setSaved]=useState(false),[copied,setCopied]=useState(false),dialog=useRef(null)
 useEffect(()=>{const el=dialog.current;if(!el)return;if(open&&!el.open){el.showModal();setSaved(false);setCopied(false)}else if(!open&&el.open)el.close()},[open])
 const finish=PAINTS.find(p=>p[1]===paint)?.[0]
 const draft=()=>['Vehicle enquiry — '+car.brand+' '+car.model+' / '+car.edition,'Preferred finish: '+finish,'Name: '+name,'Email: '+email,'Phone: '+phone,'Message: '+message].join('\n')
 function submit(e){e.preventDefault();try{localStorage.setItem('apex-enquiry',draft())}catch{}setSaved(true)}
 async function copy(){try{await navigator.clipboard.writeText(draft());setCopied(true)}catch{setCopied(false)}}
 function download(){const blob=new Blob([draft()],{type:'text/plain'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='APEX-'+car.id+'-enquiry.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <dialog ref={dialog} className="inquiry" onCancel={onClose} onClose={onClose}><div className="dialog-head"><span className="eyebrow">OWNERSHIP ENQUIRY</span><button aria-label="Close enquiry" onClick={onClose}>×</button></div><h2>Let's talk {car.model}.</h2><p>Your configuration: <strong>{finish}</strong> / {car.edition}</p>{saved?<div className="draft-result"><h3>Enquiry draft prepared.</h3><p>This demo is not connected to a dealership. Nothing has been sent. Copy or download your enquiry to share with a seller.</p><button className="btn solid full" onClick={copy}>{copied?'Copied':'Copy enquiry'} <Arrow/></button><button className="btn outline full" onClick={download}>Download enquiry</button><button className="edit-link" onClick={()=>setSaved(false)}>Edit details</button></div>:<form onSubmit={submit}><label>Full name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Your name"/></label><label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></label><label>Phone (optional)<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel" placeholder="+92 ..."/></label><label>Additional notes<textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Preferred delivery, finance or trade-in details" rows="3"/></label><button className="btn solid full" type="submit">Prepare enquiry <Arrow/></button><small>Creates a local enquiry draft. Dealer connection is not yet configured.</small></form>}</dialog>
}
function AssetPreflight({car,onLoaded}){
 useGLTF(car.url)
 useEffect(()=>onLoaded(car.id),[car.id,onLoaded])
 return null
}
class AssetBoundary extends React.Component{
 constructor(props){super(props);this.state={failed:false}}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){this.props.onFailure(this.props.id)}
 render(){return this.state.failed?null:this.props.children}
}
function App(){
 useSmoothScrolling()
 const [route,setRoute]=useState(()=>vehicleFromHash(window.location.hash)),[selected,setSelected]=useState(0),[paint,setPaint]=useState(FLEET[0].paint),[detailPaints,setDetailPaints]=useState({}),[open,setOpen]=useState(false),[switching,setSwitching]=useState(false),[first,setFirst]=useState(true),[loaded,setLoaded]=useState(false),[warm,setWarm]=useState(false),[assets,setAssets]=useState({}),[pending,setPending]=useState(null),[loadError,setLoadError]=useState(null)
 const car=FLEET[selected],viewCar=route||car,viewPaint=viewCar.id===car.id?paint:detailPaints[viewCar.id]||viewCar.paint,quote=()=>setOpen(true),timer=useRef(null),target=useRef(null)
 useEffect(()=>{const update=()=>{setRoute(vehicleFromHash(window.location.hash));setOpen(false)};window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update)},[])
 useEffect(()=>{const t=requestAnimationFrame(()=>{const el=route?null:document.getElementById(window.location.hash.slice(1));if(route||window.location.hash==='#purchase'){if(smoothScroller){smoothScroller.resize();smoothScroller.scrollTo(el||0,{immediate:true,force:true})}else window.scrollTo(0,el?.offsetTop||0)}});return()=>cancelAnimationFrame(t)},[route])
 const onLoaded=useCallback(id=>{setAssets(a=>a[id]===true?a:{...a,[id]:true});if(id===FLEET[0].id)setLoaded(true)},[])
 const onFailure=useCallback(id=>{setAssets(a=>({...a,[id]:false}))},[])
 const finishSwap=useCallback(()=>{
  const i=target.current;if(i===null)return
  target.current=null;clearTimeout(timer.current)
  setFirst(false);setSelected(i);setPaint(FLEET[i].paint);setPending(null);setSwitching(false)
 },[])
 useEffect(()=>()=>clearTimeout(timer.current),[])
 useEffect(()=>{if(!loaded)return;const t=setTimeout(()=>setWarm(true),4100);return()=>clearTimeout(t)},[loaded])
 useEffect(()=>{
  if(pending===null||switching)return
  const id=FLEET[pending].id
  if(assets[id]===false){setLoadError(id);setPending(null);return}
  if(!assets[id])return
  target.current=pending
  if(reduced()){finishSwap();return}
  setSwitching(true)
  // Safety fallback for a suspended/off-screen WebGL context; normal completion is frame-driven.
  timer.current=setTimeout(finishSwap,2500)
 },[pending,assets,switching,finishSwap])
 const choose=i=>{
  if(i===selected||switching||pending!==null)return
  setLoadError(null)
  if(assets[FLEET[i].id]===false){setLoadError(FLEET[i].id);return}
  setPending(i)
 }
 return <main className={'apex-app theme-'+viewCar.theme} style={{'--fleet-accent':viewCar.accent}}>
 {FLEET.slice(1).filter((c,i)=>pending===i+1||(warm&&(i===0||assets[FLEET[i].id]!==undefined))).map(c=><AssetBoundary key={c.id} id={c.id} onFailure={onFailure}><Suspense fallback={null}><AssetPreflight car={c} onLoaded={onLoaded}/></Suspense></AssetBoundary>)}
 {route?<VehicleDetail key={route.id} car={route} paint={viewPaint} onPaint={c=>{if(route.id===car.id)setPaint(c);else setDetailPaints(p=>({...p,[route.id]:c}))}} onQuote={quote}/>:<>
 <Hero car={car} onQuote={quote} onSelect={choose} switching={switching} onExit={finishSwap} pending={pending} first={first} onLoaded={onLoaded}/>
 {loadError&&<div className="asset-error" role="alert">Couldn't load {FLEET.find(c=>c.id===loadError)?.model}. The current car is still available. <button onClick={()=>location.reload()}>Retry</button><button onClick={()=>setLoadError(null)} aria-label="Dismiss">×</button></div>}
 <Performance key={car.id+'-perf'} car={car}/><Engineering key={car.id+'-story'} car={car}/><Configurator key={car.id+'-config'} car={car} paint={paint} setPaint={setPaint} onQuote={quote}/><Purchase car={car} paint={paint} onQuote={quote}/>
 </>}
 <footer className="site-footer v3-footer"><a href={route?"#purchase":"#top"} className="wordmark apex-wordmark">APEX<span>MOTOR CLUB</span></a><div>{route?<a href="#purchase">The collection</a>:<><a href="#engineering">Engineering</a><a href="#configure">Configurator</a></>}<a href="#purchase">Enquiry</a></div><p>Independent interactive showcase · Not affiliated with the manufacturers.</p><a href={route?"#purchase":"#top"} className="back-top">{route?"Back to collection":"Back to top ↑"}</a></footer><Inquiry key={viewCar.id+'-inquiry'} car={viewCar} open={open} onClose={()=>setOpen(false)} paint={viewPaint}/></main>
}
createRoot(document.getElementById('root')).render(<App/>)
