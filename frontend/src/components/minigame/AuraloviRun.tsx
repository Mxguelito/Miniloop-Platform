import BrandMark from "../branding/BrandMark";
import { useEffect, useReducer, useRef } from "react";
import { ArrowUp, Pause, Play, PackageCheck, RotateCcw } from "lucide-react";
import { initialRun, jumpHeight, RUN_LEVELS, runReducer } from "../../utils/auraloviRun";
import "../../styles/auralovi-run.css";
import rider from "../../assets/landing/auralovi-run-rider.webp";
import pkg from "../../assets/landing/auralovi-run-package.webp";
import building from "../../assets/landing/auralovi-run-building.webp";
import market from "../../assets/landing/auralovi-run-market.webp";

export default function AuraloviRun(){
 const [state,dispatch]=useReducer(runReducer,undefined,()=>initialRun());
 const level=RUN_LEVELS[state.level],running=state.phase==="running";
 const controls=useRef<HTMLDivElement>(null);
 const jumpButton=useRef<HTMLButtonElement>(null);
 const run=(type:"start"|"resume"|"retry"|"next")=>{dispatch({type});requestAnimationFrame(()=>jumpButton.current?.focus({preventScroll:true}));};
 useEffect(()=>{
  if(!running)return;
  let frame=0,last=performance.now();
  const loop=(now:number)=>{dispatch({type:"tick",seconds:(now-last)/1000});last=now;frame=requestAnimationFrame(loop);};
  frame=requestAnimationFrame(loop);
  const pause=()=>dispatch({type:"pause"});
  const hidden=()=>{if(document.hidden)pause()};
  window.addEventListener("blur",pause);
  document.addEventListener("visibilitychange",hidden);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener("blur",pause);document.removeEventListener("visibilitychange",hidden);};
 },[running]);
 const position=(d:number)=>18+d-state.distance;
 const visible=(d:number)=>position(d)>-8&&position(d)<108;
 const progress=Math.min(100,100*state.distance/level.finish);
 const message={ready:"¡Listo para repartir!",running:"En ruta",paused:"Juego en pausa",failed:"¡Cuidado con la barrera!",complete:"¡Nivel completado!",won:"¡Circuito completado!"}[state.phase];
 return <section className="auralovi-run auralovi-run--levels" aria-label="AURALOVI RUN">
  <div className="auralovi-run__header"><div><h2 className="auralovi-run__title" aria-label="AURALOVI RUN"><BrandMark variant="horizontal" decorative/><span className="auralovi-run__edition">RUN</span></h2><p className="auralovi-run__description">Recolectá paquetes y saltá las barreras del barrio.</p></div></div>
  <div className="run-hud"><div><small>Nivel {state.level+1} de {RUN_LEVELS.length}</small><strong>{level.name}</strong></div><div><small>Paquetes</small><strong><PackageCheck size={19}/>{state.collected}/{level.packages.length}</strong></div></div>
  <div className="run-progress" role="progressbar" aria-label="Progreso del nivel" aria-valuenow={Math.floor(progress)} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${progress}%`}}/></div>
  <div className="auralovi-run__game">
   <div className="auralovi-run__world" aria-hidden="true">
    <div className="auralovi-run__building"><img src={building} alt="" className="auralovi-run__building-image"/></div>
    <div className="auralovi-run__shop"><img src={market} alt="" className="auralovi-run__shop-image"/></div>
    <div className="auralovi-run__road" style={{"--run-offset":`${-state.distance*4}px`} as React.CSSProperties}/>
    {level.packages.filter(p=>p>state.distance&&visible(p)).map(p=><div key={p} className="auralovi-run__package" style={{left:`${position(p)}%`}}><img src={pkg} alt="" className="auralovi-run__package-image"/></div>)}
    {level.barriers.filter(visible).map(b=><div key={b} className="run-barrier" style={{left:`${position(b)}%`}}/>)}
    <div className="auralovi-run__player" style={{left:"18%",transform:`translate(-50%, -${jumpHeight(state.jump)}px)`}}><img src={rider} alt="" className="auralovi-run__player-image"/></div>
   </div>
   {!running&&<div className="run-overlay"><strong role="status">{message}</strong><p>{state.phase==="ready"?"La moto avanza sola. Tocá Saltar para esquivar barreras.":state.phase==="failed"?"Volvé a intentar este nivel.":state.phase==="complete"?"¡Todos los paquetes entregados! La próxima ruta será más rápida.":state.phase==="won"?"Conectaste los tres recorridos de AURALOVI.":"Continuá cuando estés listo."}</p>
   {state.phase==="won"?<button className="auralovi-run__play" onClick={()=>dispatch({type:"restart"})}><RotateCcw size={17}/> Volver a jugar</button>:<button className="auralovi-run__play" onClick={()=>run(state.phase==="ready"?"start":state.phase==="paused"?"resume":state.phase==="failed"?"retry":"next")}><Play size={17}/>{state.phase==="ready"?"Jugar":state.phase==="paused"?"Continuar":state.phase==="failed"?"Reintentar":"Siguiente nivel"}</button>}</div>}
  </div>
  <div ref={controls} className="run-controls" onKeyDown={e=>{if(running&&(e.key==="ArrowUp"||e.key.toLowerCase()==="w"||(e.code==="Space"&&e.target===jumpButton.current))){e.preventDefault();if(!e.repeat)dispatch({type:"jump"})}}}>
   <button ref={jumpButton} className="run-jump" disabled={!running} onClick={()=>dispatch({type:"jump"})}><ArrowUp size={23}/> Saltar</button>
   <button className="run-pause" disabled={!running} onClick={()=>dispatch({type:"pause"})}><Pause size={19}/> Pausar</button>
  </div>
  <p className="run-help">Celular: tocá Saltar. Computadora: espacio o flecha arriba con el control enfocado.</p>
 </section>
}
