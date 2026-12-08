export const TURN_DURATION=1250;
export const HOLD_DURATION=2800;
export const ROTATION_DEGREES_PER_SECOND=8;
export const shortestTurn=(start,target,period)=>((target-start+period/2)%period+period)%period-period/2;
export function focusMotion(from,to,now,period=360){
 return {from,to:[from[0]+shortestTurn(from[0],to[0],period),to[1]],start:now};
}
export function sampleFocus(motion,now){
 const progress=Math.min(1,Math.max(0,(now-motion.start)/TURN_DURATION));
 const ease=1-Math.pow(1-progress,3);
 return {angles:motion.from.map((v,i)=>v+(motion.to[i]-v)*ease),done:progress===1};
}
