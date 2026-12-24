import {test} from "node:test";
import assert from "node:assert/strict";
import {porcentajeValido, ejemploRecargo, nombrePeriodo} from "../src/utils/cobranzas.ts";

test("acepta porcentajes ingresados con coma o punto sin sugerir una tasa",()=>{
  assert.equal(porcentajeValido("2,5"),"2.5");
  assert.equal(porcentajeValido("0,01"),"0.01");
  assert.equal(porcentajeValido("100"),"100");
  for(const v of ["","0","-1","100,01","2,,5","1e2","2.555","NaN","Infinity"])assert.equal(porcentajeValido(v),null);
});
test("el ejemplo ilustrativo explica el importe sin calcular deudas reales",()=>{
  assert.deepEqual(ejemploRecargo("2,5"),{base:10000,recargo:250,total:10250});
  assert.deepEqual(ejemploRecargo("0,01"),{base:10000,recargo:1,total:10001});
  assert.equal(ejemploRecargo(""),null);
  assert.match(nombrePeriodo(12,2026),/diciembre.*2026/);
});
