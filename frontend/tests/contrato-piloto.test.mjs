import {test} from "node:test";
import assert from "node:assert/strict";
import {documentoPilotoValido, reciboCoincide, textoReciboPiloto} from "../src/utils/contratoPiloto.ts";

const doc = {version:"demo-1",titulo:"Simulación",texto:"Documento ficticio",sha256:"a".repeat(64)};
const recibo = {...doc, referencia:"12345678-1234-1234-1234-123456789abc", consorcio_id:1, usuario_id:2, creado_en:"2026-12-26T09:00:00Z", piloto:true};

test("valida el documento de prueba sin inferir contenido",()=>{
  assert.equal(documentoPilotoValido(doc),true);
  for(const v of [null,{}, {...doc,texto:""},{...doc,sha256:"inventado"},{...doc,titulo:undefined}])assert.equal(documentoPilotoValido(v),false);
});

test("solo admite un comprobante del mismo consorcio y documento exacto",()=>{
  assert.equal(reciboCoincide(recibo,1,doc),true);
  for(const cambio of [{consorcio_id:2},{version:"demo-2"},{texto:"Otro texto"},{titulo:"Otro documento"},{sha256:"b".repeat(64)},{piloto:false},{referencia:"inventada"},{usuario_id:0},{creado_en:"sin fecha"}])assert.equal(reciboCoincide({...recibo,...cambio},1,doc),false);
});

test("el comprobante descargable preserva texto, huella, referencia y carácter ficticio",()=>{
  const texto = textoReciboPiloto(recibo);
  for (const fragmento of [recibo.texto, recibo.sha256, recibo.referencia, "DOCUMENTO FICTICIO", "2026-12-26T09:00:00.000Z"]) {
    assert.ok(texto.includes(fragmento));
  }
});
