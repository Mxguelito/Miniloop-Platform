import {test} from "node:test";
import assert from "node:assert/strict";
import {normalizarPrecioARS,precioVisible,precioGuardadoCoincide} from "../src/utils/precioARS.ts";
test("precio argentino conserva miles y centavos antes de guardar",()=>{
  for(const value of ["2500","2.500","2.500,00","2500.00","2500,0","$ 2.500,00"]) assert.equal(normalizarPrecioARS(value),"2500.00");
  assert.equal(normalizarPrecioARS("3,50"),"3.50");
  assert.equal(normalizarPrecioARS("3.50"),"3.50");
  assert.equal(normalizarPrecioARS("2.500,50"),"2500.50");
  assert.equal(normalizarPrecioARS("99.999.999,99"),"99999999.99");
  for(const bad of ["0","-5","2,500","2.5.00","1e3","2500,123","100000000","NaN","","1.000,","0.001","0,001"]) assert.equal(normalizarPrecioARS(bad),null);
  assert.match(precioVisible("2500.00"),/2\.500,00/);
});

test("la confirmación utiliza el precio guardado, sin corregir valores por suposición",()=>{
  assert.equal(precioGuardadoCoincide("2500.00","2500.00"),true);
  assert.equal(precioGuardadoCoincide("3.50","2500.00"),false);
  assert.equal(precioGuardadoCoincide("NaN","2500.00"),false);
});
