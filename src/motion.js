export const clamp=v=>Math.max(0,Math.min(1,v))
export const smooth=(a,b,t)=>a+(b-a)*t
export const eased=t=>t*t*(3-2*t)
export const smoother=t=>t*t*t*(t*(t*6-15)+10)
export const segment=(p,a,b)=>clamp((p-a)/(b-a))
export const HERO_START=6.85
export const HERO_INTRO_END=3.72
export const HERO_CAR_START=1.28
export const STORY_ENTRY_END=2.45
export const STORY_PARK=.90
export const DRIFT_RADIUS=2.85
export const HERO_BRAKE_IMPACT=.006
export const BRAKE_IMPACT=.009
export const PARK_BRAKE_DURATION=.70
export const HERO_EXIT_SECONDS=4.2
export const HERO_WHEEL_SCALE=.55
export const STORY_CHAPTER_CUTS=[.06,.182,.305,.474,.699]
export const STORY_TEXT_END=.85
export const storyTextOpacity=p=>1-smoother(segment(p,.825,STORY_TEXT_END))
export function storyChapter(p){return STORY_CHAPTER_CUTS.findIndex(cut=>p<cut)===-1?STORY_CHAPTER_CUTS.length:STORY_CHAPTER_CUTS.findIndex(cut=>p<cut)}
// Ground-anchored compression settles even when the user stops scrolling.
export function parkBrakeCompression(t){
 if(t<0||t>=PARK_BRAKE_DURATION)return 0
 return BRAKE_IMPACT*eased(segment(t,0,.22))*(1-eased(segment(t,.22,PARK_BRAKE_DURATION)))
}
export function heroIntro(t){
 const q=segment(t,HERO_CAR_START,3.48),move=1-(1-q)**2.25
 const brake=eased(segment(t,3.02,3.36))*(1-eased(segment(t,3.36,3.72)))
 return {travel:-HERO_START*(1-move),roll:HERO_START*move,nav:eased(segment(t,0,.48)),copy:eased(segment(t,.52,.99)),title:eased(segment(t,1.00,1.66)),move,brake,pitch:0,compression:HERO_BRAKE_IMPACT*brake}
}
export function heroPose(t,p){
 const intro=heroIntro(t),exit=smoother(segment(p,.03,.94))
 return {travel:intro.travel+9.9*exit,roll:intro.roll+9.9*exit,steer:0,pitch:0,compression:intro.compression*(1-exit),brake:intro.brake*(1-exit)}
}
export function storyEntry(t){
 return 1-(1-segment(t,0,STORY_ENTRY_END))**2.3
}
function drivingDistance(p){
 const start=0,accel=.13,brake=.80,end=STORY_PARK
 const ramp=accel-start,stop=end-brake
 const q=segment(p,start,accel),r=segment(p,brake,end)
 if(p<accel)return ramp*(q**3-.5*q**4)
 const cruising=ramp*.5+Math.max(0,Math.min(p,brake)-accel)
 return cruising+stop*(r-r**3+.5*r**4)
}
// Integral of the road-speed pause, smooth into and out of the actual donut.
function driftRoadPause(p){
 const a=.40,b=.43,c=.72,d=.75
 const u=segment(p,a,b),v=segment(p,c,d)
 return (b-a)*(u**3-.5*u**4)+Math.max(0,Math.min(p,c)-b)+(d-c)*(v-v**3+.5*v**4)
}
const shot=(p,a,b,c,d)=>smoother(segment(p,a,b))*(1-smoother(segment(p,c,d)))
export function drivePose(p,entry=1){
 const enter=clamp(entry),turn=smoother(segment(p,.43,.72)),theta=2*Math.PI*turn
 const drift=turn===0||turn===1?0:Math.sin(Math.PI*turn)
 // The centre of the car follows a closed circle, not a rotation in place.
 // Yaw follows the tangent, with a modest inward slip angle and countersteer.
 const driftX=DRIFT_RADIUS*(1-Math.cos(theta)),driftZ=DRIFT_RADIUS*Math.sin(theta)
 const yaw=theta+.32*drift
 const rearShot=shot(p,.475,.52,.581,.597)
 // Remain in the same cinematic pass, gliding from the rear lamp to the rear wheel.
 const rearWheelBlend=smoother(segment(p,.539,.553))
 const frontShot=shot(p,.591,.618,.642,.67)
 const wheelShot=shot(p,.70,.735,.75,.79)
 const park=smoother(segment(p,.78,STORY_PARK))
 const distance=76*drivingDistance(p),floor=Math.max(0,distance-76*driftRoadPause(p))
 const brake=shot(p,.48,.52,.55,.59),finalBrake=smoother(segment(p,.83,.885))
 return {travel:-8.8*(1-enter)+driftZ,roll:8.8*enter+distance+2.4*turn,floor,slide:driftX,yaw,theta,driftX,driftZ,
  angle:smooth(Math.PI,2.10,park),steer:-35*drift-27*park,follow:.54,park,drift,rearShot,rearWheelBlend,frontShot,wheelShot,brake:Math.max(brake,finalBrake*.78),headlight:smoother(segment(p,.43,.48)),roadAlpha:enter*(1-park)}
}

// One continuous eased navigation: reach the performance marker at the
// familiar hero-exit time, without easing to a stop at that marker.
export function engineeringDuration(performanceDistance,totalDistance){
 if(totalDistance<=0||performanceDistance<=1)return 2.6
 const ratio=clamp(performanceDistance/totalDistance)
 let lo=0,hi=1
 for(let i=0;i<32;i++){const mid=(lo+hi)/2;if(smoother(mid)<ratio)lo=mid;else hi=mid}
 return HERO_EXIT_SECONDS/Math.max(.2,(lo+hi)/2)
}
export const CONFIG_ROAD_SPEED=2.7
export const CONFIG_WHEEL_RADIUS=.34
export const PAINT_CYCLE_MS=2800
export function configTravel(distance,dt,spin){return distance+(spin?CONFIG_ROAD_SPEED*Math.min(Math.max(dt,0),.10):0)}

// Opposite camera flank from the old .57-radian view: nose projects right.
export const CONFIG_DEFAULT_ANGLE=Math.PI-.78
export const CONFIG_DEFAULT_ZOOM=1.11
export const CONFIG_DEFAULT_STEER=3
export const CONFIG_ROAD_REPEAT=3.2
export const configRoadOffset=distance=>-(distance%CONFIG_ROAD_REPEAT)
