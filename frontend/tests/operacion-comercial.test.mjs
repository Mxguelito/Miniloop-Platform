import {test} from 'node:test';
import assert from 'node:assert/strict';
import {esPedidoAbierto,siguienteAccionPedido,filtrarPedidos,estadoStock,coincideStock} from '../src/utils/operacionComercial.ts';
test('delivery no permite finalizar manualmente ni marcar listo sin llegada confirmada',()=>{
  assert.equal(siguienteAccionPedido({estado:'LISTO',tipo_entrega:'DELIVERY'},'LLEGADA_CONFIRMADA'),null);
  assert.equal(siguienteAccionPedido({estado:'PREPARANDO',tipo_entrega:'DELIVERY'}),null);
  assert.equal(siguienteAccionPedido({estado:'PREPARANDO',tipo_entrega:'DELIVERY'},'EN_COMERCIO'),null);
  assert.equal(siguienteAccionPedido({estado:'PREPARANDO',tipo_entrega:'DELIVERY'},'LLEGADA_CONFIRMADA').estado,'LISTO');
});
test('retiro mantiene las tres transiciones válidas; estados finales y tipos desconocidos no finalizan',()=>{
  assert.equal(siguienteAccionPedido({estado:'PENDIENTE',tipo_entrega:'RETIRO'}).estado,'PREPARANDO');
  assert.equal(siguienteAccionPedido({estado:'PREPARANDO',tipo_entrega:'RETIRO'}).estado,'LISTO');
  assert.equal(siguienteAccionPedido({estado:'LISTO',tipo_entrega:'RETIRO'}).estado,'ENTREGADO');
  assert.equal(siguienteAccionPedido({estado:'LISTO',tipo_entrega:'OTRO'}),null);
  assert.equal(siguienteAccionPedido({estado:'CANCELADO',tipo_entrega:'RETIRO'}),null);
});
const p=(id,estado,fecha_creacion,nombre='Ana')=>({id,estado,fecha_creacion,usuario:{nombre},tipo_entrega:'RETIRO'});
test('bandeja conserva listos como abiertos, evita enterrar pendientes nuevos en historial y ordena por antigüedad',()=>{
  const lista=[p(1,'ENTREGADO','2026-12-24'),p(2,'LISTO','2026-12-23'),p(3,'PENDIENTE','2026-12-22'),p(4,'CANCELADO','2026-12-25'),p(5,'PREPARANDO','2026-12-24')];
  assert.equal(esPedidoAbierto('LISTO'),true);
  assert.deepEqual(filtrarPedidos(lista,'ABIERTOS','').map(x=>x.id),[3,2,5]);
  assert.deepEqual(filtrarPedidos(lista,'HISTORIAL','').map(x=>x.id),[4,1]);
  assert.deepEqual(filtrarPedidos(lista,'TODOS','#2').map(x=>x.id),[2]);
  assert.equal(lista[0].id,1);
});
test('alertas de stock coinciden con el umbral del resumen; se excluye inventario inactivo',()=>{
  const activo=stock=>({estado:'ACTIVO',stock});
  assert.equal(estadoStock(activo(0)),'AGOTADO');assert.equal(estadoStock(activo(1)),'BAJO');assert.equal(estadoStock(activo(5)),'BAJO');assert.equal(estadoStock(activo(6)),'DISPONIBLE');
  assert.equal(coincideStock(activo(0),'ALERTAS'),true);assert.equal(coincideStock(activo(5),'ALERTAS'),true);assert.equal(coincideStock(activo(6),'ALERTAS'),false);assert.equal(coincideStock({estado:'INACTIVO',stock:0},'ALERTAS'),false);
});
