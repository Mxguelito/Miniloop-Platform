import test from "node:test";
import assert from "node:assert/strict";
import {progresoProyecto,presupuestoProyecto,accionesProyecto} from "../src/utils/pulsoProyectos.ts";
test("avance representa hitos y no gasto",()=>{
  for(const etapa of [0,1,2,3,4]) assert.equal(progresoProyecto({etapa,cancelado:false}).porcentaje,etapa*25);
  assert.equal(progresoProyecto({etapa:4,cancelado:false}).estado,"Finalizado");
  assert.equal(progresoProyecto({etapa:2,cancelado:true}).estado,"Cancelado");
  assert.equal(progresoProyecto({etapa:5,cancelado:false}),null);
});
test("presupuesto opcional, exceso y datos inválidos",()=>{
  assert.deepEqual(presupuestoProyecto({presupuesto:null,gastos_registrados:"250.00"}),{gastos:250,presupuesto:null,porcentaje:null,excedido:false});
  assert.equal(presupuestoProyecto({presupuesto:"1000",gastos_registrados:"1050"}).excedido,true);
  assert.equal(presupuestoProyecto({presupuesto:"1000",gastos_registrados:"1050"}).porcentaje,105);
  assert.equal(presupuestoProyecto({presupuesto:"0",gastos_registrados:"0"}),null);
  assert.equal(presupuestoProyecto({presupuesto:"100",gastos_registrados:"no"}),null);
});
test("acciones válidas por etapa",()=>{
  assert.deepEqual(accionesProyecto({etapa:0,cancelado:false}),["AVANZAR","CANCELAR"]);
  assert.deepEqual(accionesProyecto({etapa:4,cancelado:false}),["RETROCEDER"]);
  assert.deepEqual(accionesProyecto({etapa:1,cancelado:true}),["REABRIR"]);
});
