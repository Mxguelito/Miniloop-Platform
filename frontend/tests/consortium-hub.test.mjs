import test from "node:test";
import assert from "node:assert/strict";
import {vistasConsorcio,vistaConsorcio} from "../src/utils/consortiumHub.ts";
test("La gestión se presenta únicamente para administradores",()=>{
  assert.deepEqual(vistasConsorcio(true).map(v=>v.id),["inicio","comunidad","economia","gestion","documentos"]);
  assert.deepEqual(vistasConsorcio(false).map(v=>v.id),["inicio","comunidad","economia","documentos"]);
});
test("La vista se conserva por URL y rechaza categorías no disponibles",()=>{
  assert.equal(vistaConsorcio("documentos",false),"documentos");
  assert.equal(vistaConsorcio("gestion",false),"inicio");
  assert.equal(vistaConsorcio("gestion",true),"gestion");
  assert.equal(vistaConsorcio("desconocida",true),"inicio");
  assert.equal(vistaConsorcio(null,false),"inicio");
});
