// Pure, deterministic runner simulation. Distances are relative to the game viewport.
export const RUN_LEVELS = [
 {name:"Barrio inicial",speed:27,finish:255,packages:[35,125,213],barriers:[80,168]},
 {name:"Ruta comercial",speed:33,finish:340,packages:[38,126,215,299],barriers:[82,170,258]},
 {name:"Circuito nocturno",speed:40,finish:440,packages:[40,128,216,304,392],barriers:[84,172,260,348,420]},
] as const;
export const JUMP_DURATION=0.95;
export type RunPhase="ready"|"running"|"paused"|"failed"|"complete"|"won";
export type RunState={level:number;phase:RunPhase;distance:number;jump:number|null;collected:number};
export type RunAction={type:"start"|"jump"|"pause"|"resume"|"retry"|"next"|"restart"}|{type:"tick";seconds:number};
export const initialRun=(level=0,phase:RunPhase="ready"):RunState=>({level,phase,distance:0,jump:null,collected:0});
export const jumpHeight=(jump:number|null)=>jump===null?0:84*4*(jump/JUMP_DURATION)*(1-jump/JUMP_DURATION);
export function runReducer(s:RunState,a:RunAction):RunState {
 const level=RUN_LEVELS[s.level];
 switch(a.type){
  case "start":return s.phase==="ready"?{...s,phase:"running"}:s;
  case "pause":return s.phase==="running"?{...s,phase:"paused"}:s;
  case "resume":return s.phase==="paused"?{...s,phase:"running"}:s;
  case "retry":return s.phase==="failed"?initialRun(s.level,"running"):s;
  case "next":return s.phase==="complete"&&s.level<RUN_LEVELS.length-1?initialRun(s.level+1,"running"):s;
  case "restart":return initialRun();
  case "jump":return s.phase==="running"&&s.jump===null?{...s,jump:0}:s;
  case "tick":{
   if(s.phase!=="running"||!Number.isFinite(a.seconds)||a.seconds<=0)return s;
   let current=s,remaining=Math.min(a.seconds,.10);
   // Substeps keep collision detection independent of dropped frames.
   while(remaining>0&&current.phase==="running"){
    const dt=Math.min(remaining,1/120);remaining-=dt;
    const distance=Math.min(level.finish,current.distance+level.speed*dt);
    const elapsed=current.jump===null?null:current.jump+dt;
    const jump=elapsed!==null&&elapsed<JUMP_DURATION?elapsed:null;
    const blocked=level.barriers.some(b=>Math.abs(b-distance)<=5&&jumpHeight(jump)<30);
    const collected=level.packages.filter(p=>p<=distance).length;
    current={...current,distance,jump,collected,phase:blocked?"failed":distance>=level.finish?(s.level===RUN_LEVELS.length-1?"won":"complete"):"running"};
   }
   return current;
  }
 }
}
