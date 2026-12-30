import assert from 'node:assert/strict'
import {heroIntro,heroPose,drivePose,storyEntry,HERO_INTRO_END,HERO_START,HERO_CAR_START,STORY_PARK,STORY_ENTRY_END,DRIFT_RADIUS,HERO_BRAKE_IMPACT,BRAKE_IMPACT,PARK_BRAKE_DURATION,parkBrakeCompression,HERO_EXIT_SECONDS,HERO_WHEEL_SCALE,storyChapter,configTravel,CONFIG_ROAD_SPEED,PAINT_CYCLE_MS,CONFIG_DEFAULT_ANGLE,CONFIG_DEFAULT_ZOOM,CONFIG_DEFAULT_STEER,CONFIG_ROAD_REPEAT,CONFIG_WHEEL_RADIUS,configRoadOffset,STORY_CHAPTER_CUTS,STORY_TEXT_END,storyTextOpacity} from '../src/motion.js'
const close=(a,b)=>Math.abs(a-b)<1e-8
assert.equal(heroIntro(0).travel,-HERO_START)
assert.equal(heroIntro(.49).nav,1);assert.equal(heroIntro(.49).copy,0)
assert.equal(heroIntro(.99).copy,1);assert.equal(heroIntro(.99).title,0)
assert.equal(heroIntro(HERO_CAR_START).move,0)
assert.ok(heroIntro(HERO_CAR_START).title>.35&&heroIntro(HERO_CAR_START).title<.65)
assert.ok(heroIntro(1.45).move>0)
assert.ok(close(heroIntro(3.36).compression,HERO_BRAKE_IMPACT)&&HERO_BRAKE_IMPACT===.006)
assert.equal(heroIntro(3.36).pitch,0);assert.ok(close(heroIntro(HERO_INTRO_END).compression,0))
assert.equal(heroPose(HERO_INTRO_END,0).travel,0);assert.equal(heroPose(HERO_INTRO_END,1).travel,9.9)
let prev=heroPose(0,0)
for(let t=1/60;t<HERO_INTRO_END;t+=1/60){const n=heroPose(t,0);assert.ok(n.travel>=prev.travel-1e-8);assert.ok(close(n.travel-prev.travel,n.roll-prev.roll));prev=n}
assert.equal(drivePose(0,storyEntry(0)).travel,-8.8)
assert.ok(drivePose(0,storyEntry(1)).travel>-8.8)
assert.equal(drivePose(0,storyEntry(STORY_ENTRY_END)).travel,0)
assert.ok(drivePose(0,storyEntry(STORY_ENTRY_END)).roll>0)
let old=drivePose(0),arc=0
for(let p=.001;p<STORY_PARK;p+=.001){const n=drivePose(p);assert.ok(n.roll>old.roll);assert.ok(n.floor>=old.floor-1e-8);assert.ok(n.yaw>=old.yaw-1e-9);arc+=Math.hypot(n.driftX-old.driftX,n.driftZ-old.driftZ);old=n}
assert.ok(Math.abs(arc-2*Math.PI*DRIFT_RADIUS)<.05,'car drives the full actual ground circle')
assert.ok(close(drivePose(.575).driftX,2*DRIFT_RADIUS))
assert.ok(close(drivePose(.575).driftZ,0))
assert.ok(close(drivePose(.72).yaw,Math.PI*2)&&close(drivePose(.72).travel,0)&&close(drivePose(.72).slide,0))
assert.ok(close(drivePose(.50).floor,drivePose(.68).floor),'ground stationary during circular drift')
assert.ok(drivePose(.535).rearShot>.95&&drivePose(.535).brake>.95)
assert.ok(drivePose(.535).rearWheelBlend<.01)
assert.ok(drivePose(.563).rearWheelBlend>.99&&drivePose(.563).rearShot>.95)
assert.ok(drivePose(.58).rearShot>.99&&drivePose(.58).rearWheelBlend>.99)
assert.ok(close(parkBrakeCompression(.22),BRAKE_IMPACT))
assert.equal(parkBrakeCompression(0),0);assert.equal(parkBrakeCompression(PARK_BRAKE_DURATION),0)
assert.ok(HERO_EXIT_SECONDS>=4&&HERO_WHEEL_SCALE<=.6)
assert.equal(storyChapter(.059),0);assert.equal(storyChapter(.061),1);assert.equal(storyChapter(.251),2);assert.equal(storyChapter(.33),3);assert.equal(storyChapter(.55),4);assert.equal(storyChapter(.75),5);assert.equal(storyChapter(1),5)
assert.equal(configTravel(2,.1,false),2);assert.ok(close(configTravel(2,.1,true),2+CONFIG_ROAD_SPEED*.1));assert.equal(PAINT_CYCLE_MS,2800)
assert.ok(Math.cos(CONFIG_DEFAULT_ANGLE)<0&&Math.sin(CONFIG_DEFAULT_ANGLE)>0,'camera sees front and opposite flank; nose projects right')
assert.equal(CONFIG_DEFAULT_ZOOM,1.11);assert.equal(CONFIG_DEFAULT_STEER,3)
let distance=0
for(let i=0;i<240;i++){
 const next=configTravel(distance,1/60,true)
 const delta=next-distance
 const phaseDelta=next/CONFIG_WHEEL_RADIUS-distance/CONFIG_WHEEL_RADIUS
 assert.ok(close(phaseDelta*CONFIG_WHEEL_RADIUS,delta))
 const roadDelta=configRoadOffset(next)-configRoadOffset(distance)
 assert.ok(close(roadDelta,-delta)||close(roadDelta,-delta+CONFIG_ROAD_REPEAT))
 distance=next
}
assert.equal(configRoadOffset(configTravel(distance,.1,false)),configRoadOffset(distance))
const oldCuts=[.06,.19,.32,.50,.74,.90],newCuts=[...STORY_CHAPTER_CUTS,STORY_TEXT_END]
assert.equal(oldCuts[0],newCuts[0])
for(let i=1;i<newCuts.length;i++)assert.ok(newCuts[i]-newCuts[i-1]<oldCuts[i]-oldCuts[i-1])
assert.equal(storyTextOpacity(.80),1);assert.equal(storyTextOpacity(STORY_TEXT_END),0)
assert.ok(drivePose(.62).frontShot>.95&&drivePose(.74).wheelShot>.95)
assert.ok(drivePose(.899).roll<drivePose(STORY_PARK).roll)
assert.equal(drivePose(STORY_PARK).steer,-27)
assert.equal(drivePose(1).angle,2.10);assert.equal(drivePose(STORY_PARK).roll,drivePose(1).roll)
assert.equal(drivePose(STORY_PARK).roadAlpha,0)
console.log('PASS — slower hero exit, two ground-anchored brake impacts, shorter AERO chapter, automatic arrival, '+arc.toFixed(2)+'m circular drift, rear-light-to-rear-wheel camera transition and final stop')
