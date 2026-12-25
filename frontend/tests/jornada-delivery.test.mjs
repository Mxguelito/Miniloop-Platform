import assert from "node:assert/strict";
import {test} from "node:test";
import {etapaRepartidor,estadoRepartidor,esDevolucionEnCamino,puedeMostrarRetiro,identidadEntrega} from "../src/utils/jornadaDelivery.ts";
test("las etapas no confunden devoluciones y bloqueos con entregas normales",()=>{
  for(const [estado,etapa] of [["ASIGNADA",0],["EN_COMERCIO",0],["LLEGADA_CONFIRMADA",1],["RETIRADO",2],["EN_CAMINO",2],["ESPERANDO_AL_CLIENTE",3],["EN_DEVOLUCION",-1],["BLOQUEADA_CODIGO_RETIRO",-1]]) assert.equal(etapaRepartidor(estado),etapa);
  assert.equal(esDevolucionEnCamino("EN_DEVOLUCION"),true);
  assert.equal(esDevolucionEnCamino("DEVOLUCION_EN_COMERCIO"),false);
  assert.equal(estadoRepartidor("DEVOLUCION_CONFIRMADA"),"Pendiente de inspección");
});
test("código de retiro disponible solo para un pedido listo; los códigos se invalidan al cambiar etapa o asignación",()=>{
  assert.equal(puedeMostrarRetiro("LLEGADA_CONFIRMADA","LISTO"),true);
  assert.equal(puedeMostrarRetiro("LLEGADA_CONFIRMADA","PREPARANDO"),false);
  assert.equal(puedeMostrarRetiro("LLEGADA_CONFIRMADA",undefined),false);
  assert.equal(puedeMostrarRetiro("ASIGNADA","LISTO"),false);
  const e={id:1,estado:"EN_COMERCIO",cantidad_liberaciones:0};
  assert.notEqual(identidadEntrega(e),identidadEntrega({...e,estado:"LLEGADA_CONFIRMADA"}));
  assert.notEqual(identidadEntrega(e),identidadEntrega({...e,cantidad_liberaciones:1}));
  assert.notEqual(identidadEntrega(e),identidadEntrega({...e,id:2}));
});
