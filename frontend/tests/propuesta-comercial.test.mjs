import {test} from "node:test";
import assert from "node:assert/strict";
import { PRECIO_PRIMER_CONSORCIO, unidadesPropuesta, costoPorUnidad, textoPropuesta } from "../src/utils/propuestaComercial.ts";

test("respeta el precio confirmado y calcula una distribución equivalente",()=>{
  assert.equal(PRECIO_PRIMER_CONSORCIO,320000);
  assert.equal(costoPorUnidad("20"),16000);
  assert.equal(costoPorUnidad("12"),320000/12);
});
test("no fabrica resultados para números inválidos",()=>{
  for(const valor of ["","0","-1","2.5","2e3","10001","abc"," 12 "]) {
    assert.equal(unidadesPropuesta(valor),null);
    assert.equal(costoPorUnidad(valor),null);
  }
});
test("la presentación descargada conserva las limitaciones de la propuesta",()=>{
  const texto=textoPropuesta();
  for(const fragmento of ["320.000","No constituye oferta vinculante","persona humana","No incluye Market, Delivery ni custodia","somosminiloop@gmail.com"]) assert.ok(texto.includes(fragmento));
});
