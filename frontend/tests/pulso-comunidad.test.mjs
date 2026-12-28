import {test} from "node:test";
import assert from "node:assert/strict";
import {importePulso,movimientosPulso,recaudacionPulso} from "../src/utils/pulsoComunidad.ts";

test("el pulso representa los importes reales sobre la misma escala",()=>{
  const datos=movimientosPulso({total_ingresos:"100.00",total_gastos:"25.00",saldo:"75.00"});
  assert.deepEqual(datos,{ingresos:100,gastos:25,saldo:75,ingresoBarra:100,gastoBarra:25,sinMovimientos:false});
  const deficit=movimientosPulso({total_ingresos:"50.00",total_gastos:"100.00",saldo:"-50.00"});
  assert.equal(deficit.ingresoBarra,50);assert.equal(deficit.gastoBarra,100);assert.equal(deficit.saldo,-50);
});
test("ningún movimiento es distinto de una respuesta incompleta o inválida",()=>{
  assert.deepEqual(movimientosPulso({total_ingresos:"0.00",total_gastos:"0.00",saldo:"0.00"}),{ingresos:0,gastos:0,saldo:0,ingresoBarra:0,gastoBarra:0,sinMovimientos:true});
  for(const val of [null,undefined,""," ","Infinity",false,NaN,"1e3","99999999999999999.00"])assert.equal(importePulso(val),null);
  assert.equal(movimientosPulso({total_ingresos:"100.00",total_gastos:"10.00"}),null);
});
test("recaudación parcial, sin liquidación y excedente no se confunden",()=>{
  const base={mes:12,anio:2026,total_liquidado:"100.00",total_recaudado:"75.00",total_pendiente:"25.00",porcentaje_recaudado:"75.00"};
  assert.deepEqual(recaudacionPulso(base),{liquidado:100,recaudado:75,pendiente:25,porcentaje:75,tieneMeta:true,arco:75,periodo:"diciembre 2026"});
  const sin=recaudacionPulso({...base,total_liquidado:"0.00",total_recaudado:"0.00",total_pendiente:"0.00",porcentaje_recaudado:"0.00"});
  assert.equal(sin.tieneMeta,false);assert.equal(sin.arco,0);
  const exceso=recaudacionPulso({...base,total_recaudado:"110.00",total_pendiente:"-10.00",porcentaje_recaudado:"110.00"});
  assert.equal(exceso.arco,100);assert.equal(exceso.porcentaje,110);assert.equal(exceso.pendiente,-10);
  assert.equal(recaudacionPulso({...base,mes:13}),null);assert.equal(recaudacionPulso(null),null);
});
