import {test} from 'node:test';
import assert from 'node:assert/strict';
import {etapaDelivery} from '../src/utils/seguimientoDelivery.ts';
test('ubica los estados reales de entrega en su etapa correspondiente',()=>{
 assert.equal(etapaDelivery('PENDIENTE'),0);assert.equal(etapaDelivery('ASIGNADA'),1);assert.equal(etapaDelivery('RETIRADO'),2);assert.equal(etapaDelivery('ESPERANDO_AL_CLIENTE'),2);assert.equal(etapaDelivery('ENTREGADO'),3);
});
test('no muestra progreso normal en incidencias, cancelaciones o estados desconocidos',()=>{
 for(const estado of ['SIN_REPARTIDOR','CANCELADA','BLOQUEADA_CODIGO_FINAL','EN_DEVOLUCION','DEVUELTO','CONVERTIDA_A_RETIRO','OTRO',null])assert.equal(etapaDelivery(estado),-1);
});
