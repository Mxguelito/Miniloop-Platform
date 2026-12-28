import test from "node:test";
import assert from "node:assert/strict";
import {summariseDailyOrders,paretoPriority} from "../src/utils/analyticsPresentation.ts";
test("daily analysis separates calendar dates from actual activity",()=>{
 const days=Array.from({length:28},(_,i)=>({fecha:String(i+1),cantidad:i===26?3:0}));
 const result=summariseDailyOrders(days);
 assert.equal(result.active.length,1);assert.equal(result.peak,3);assert.equal(result.scale,3);assert.equal(result.active[0].fecha,"27");
});
test("empty and zero orders have no peak days or invalid chart scale",()=>{
 for(const days of [[],[{fecha:"01",cantidad:0}]]){const r=summariseDailyOrders(days);assert.equal(r.active.length,0);assert.equal(r.peakDays,0);assert.equal(r.scale,3);}
});
test("Pareto uses full dataset and first row reaching threshold",()=>{
 const rows=[40,65,79,80,100].map(p=>({porcentaje_acumulado:p}));
 assert.deepEqual(paretoPriority(rows,100),{count:4,concentration:80});
 assert.deepEqual(paretoPriority(rows,0),{count:0,concentration:null});
 assert.deepEqual(paretoPriority([],0),{count:0,concentration:null});
});
