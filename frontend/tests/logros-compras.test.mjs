import {test} from "node:test";
import assert from "node:assert/strict";
import {logrosCompras} from "../src/utils/logrosCompras.ts";
const empty={compras_entregadas:0,comercios_distintos:0,retiros:0,delivery:0};
test("las insignias de compras solo reconocen hechos registrados y no montos",()=>{
  assert.equal(logrosCompras(empty).filter(x=>x.obtenido).length,0);
  const obtenidas=datos=>logrosCompras(datos).filter(x=>x.obtenido).map(x=>x.id);
  assert.deepEqual(obtenidas({compras_entregadas:1,comercios_distintos:1,retiros:1,delivery:0}),["primer-pedido","retiro"]);
  assert.deepEqual(obtenidas({compras_entregadas:2,comercios_distintos:2,retiros:1,delivery:1}),["primer-pedido","retiro","delivery","red"]);
  assert.deepEqual(obtenidas({compras_entregadas:200000,comercios_distintos:1,retiros:200000,delivery:0}),["primer-pedido","retiro"]);
});
test("datos incompletos o inconsistentes no se convierten en insignias bloqueadas",()=>{
  for(const datos of [null,undefined,{...empty,delivery:-1},{...empty,retiros:1},{...empty,comercios_distintos:1},{...empty,compras_entregadas:NaN},{...empty,delivery:undefined}])assert.equal(logrosCompras(datos),null);
});
