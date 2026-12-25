import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estadoComercio} from '../src/utils/estadoComercio.ts';
test('no presenta un comercio inactivo como disponible para recibir pedidos',()=>{
  assert.deepEqual(estadoComercio({estado:"INACTIVO",disponibilidad_pedidos:"RECIBIENDO_PEDIDOS"}),{activo:false,recibe:false,etiqueta:"Comercio no activo"});
});
test('pausar conserva el comercio activo y no implica cierre del comercio',()=>{
  assert.deepEqual(estadoComercio({estado:"ACTIVO",disponibilidad_pedidos:"PAUSADO"}),{activo:true,recibe:false,etiqueta:"Pedidos pausados"});
});
test('recibe pedidos solo cuando está activo y explícitamente habilitado',()=>{
  assert.equal(estadoComercio({estado:"ACTIVO",disponibilidad_pedidos:"RECIBIENDO_PEDIDOS"}).recibe,true);
  assert.equal(estadoComercio({estado:"ACTIVO",disponibilidad_pedidos:"DESCONOCIDO"}).recibe,false);
});
