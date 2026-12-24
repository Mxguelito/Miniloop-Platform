import {test} from "node:test";
import assert from "node:assert/strict";
import {mesArgentina, mesValido, porcentajeSobreTotal} from "../src/utils/periodoAdmin.ts";
test("usa el mes de Argentina antes y después de medianoche local",()=>{
  assert.equal(mesArgentina(new Date("2026-12-01T02:59:59Z")),"2026-11");
  assert.equal(mesArgentina(new Date("2026-12-01T03:00:00Z")),"2026-12");
});
test("valida el período y evita porcentajes fingidos sin observaciones",()=>{
  assert.equal(mesValido("2026-12"),true);
  for(const v of ["2026-13","2026-1","todo",null,"2100-01"])assert.equal(mesValido(v),false);
  assert.equal(porcentajeSobreTotal(0,0),null);
  assert.equal(porcentajeSobreTotal(0,3),"0,0%");
  assert.equal(porcentajeSobreTotal(1,3),"33,3%");
});
