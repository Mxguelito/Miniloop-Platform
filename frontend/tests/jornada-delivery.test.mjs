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

test("el Pulso solo carga hitos realmente confirmados, no tiempo, aceptación o distancia",async()=>{
  const {pulsoEntrega,hitosPulso}=await import("../src/utils/jornadaDelivery.ts");
  assert.equal(hitosPulso.length,4);
  for(const [estado,carga] of [["ASIGNADA",0],["EN_COMERCIO",0],["LLEGADA_CONFIRMADA",1],["RETIRADO",2],["EN_CAMINO",2],["ESPERANDO_AL_CLIENTE",3],["ENTREGADO",4]])assert.equal(pulsoEntrega(estado),carga);
  for(const estado of ["EN_DEVOLUCION","DEVOLUCION_EN_COMERCIO","DEVOLUCION_CONFIRMADA","DEVOLUCION_CON_PROBLEMA","DEVUELTO","CANCELADA","CONVERTIDA_A_RETIRO","BLOQUEADA_CODIGO_LLEGADA","BLOQUEADA_CODIGO_RETIRO","BLOQUEADA_CODIGO_FINAL","BLOQUEADA_CODIGO_DEVOLUCION","DESCONOCIDO"])assert.equal(pulsoEntrega(estado),null);
});
test("las insignias son acumulativas, no dependen de velocidad ni fecha y no inventan entregas",async()=>{
  const {trayectoriaPulso}=await import("../src/utils/jornadaDelivery.ts");
  for(const [total,nombre,meta] of [[0,"Sin insignia",1],[1,"Chispa",5],[4,"Chispa",5],[5,"Órbita",20],[20,"Constelación",50],[50,"Galaxia",null],[200000,"Galaxia",null]]) {
    const nivel=trayectoriaPulso(total);
    assert.equal(nivel.nombre,nombre);assert.equal(nivel.meta,meta);assert.equal(nivel.total,total);
  }
  for(const total of [-1,NaN,Infinity,1.5])assert.equal(trayectoriaPulso(total),null);
});
