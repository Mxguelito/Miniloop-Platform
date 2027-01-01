import test from "node:test";
import assert from "node:assert/strict";
import {initialRun,runReducer,RUN_LEVELS} from "../src/utils/auraloviRun.ts";
const step=(s,seconds=.02)=>runReducer(s,{type:"tick",seconds});
test("runner remains idle until started, pauses and resumes without moving",()=>{
 let s=initialRun();assert.equal(step(s),s);s=runReducer(s,{type:"start"});s=step(s);
 s=runReducer(s,{type:"pause"});assert.equal(step(s),s);s=runReducer(s,{type:"resume"});assert.ok(step(s).distance>s.distance);
});
test("collision fails and retry resets the same level",()=>{
 let s=initialRun(1,"running");for(let i=0;i<300&&s.phase==="running";i++)s=step(s);
 assert.equal(s.phase,"failed");s=runReducer(s,{type:"retry"});assert.deepEqual(s,initialRun(1,"running"));
});
test("all three levels are achievable, collect every package, and unlock sequentially",()=>{
 let s=initialRun(0,"running");
 for(let i=0;i<RUN_LEVELS.length;i++){
  const level=RUN_LEVELS[i];
  for(let t=0;t<2000&&s.phase==="running";t++){
   if(s.jump===null&&level.barriers.some(b=>b-s.distance>0&&b-s.distance<=level.speed*.47))s=runReducer(s,{type:"jump"});
   s=step(s);
  }
  assert.equal(s.collected,level.packages.length);
  assert.equal(s.phase,i===RUN_LEVELS.length-1?"won":"complete");
  if(s.phase==="complete")s=runReducer(s,{type:"next"});
 }
 assert.deepEqual(runReducer(s,{type:"restart"}),initialRun());
});
test("jump cannot be repeated mid-air and levels cannot be skipped",()=>{
 let s=initialRun(0,"running");assert.equal(runReducer(s,{type:"next"}),s);
 s=runReducer(s,{type:"jump"});s=step(s);assert.equal(runReducer(s,{type:"jump"}),s);
});
