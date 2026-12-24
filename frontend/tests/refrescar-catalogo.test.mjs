import {test} from 'node:test';
import assert from 'node:assert/strict';
import {refrescarCatalogo} from '../src/utils/refrescarCatalogo.ts';

test('una falla al refrescar no lanza otro error de creación del pedido',async()=>{
  const r=await refrescarCatalogo(async()=>{throw new Error("sin conexión");});
  assert.deepEqual(r,{ok:false});
});
test('la lectura actualiza únicamente los productos activos',async()=>{
  const r=await refrescarCatalogo(async()=>[{id:1,estado:"ACTIVO",stock:0},{id:2,estado:"INACTIVO",stock:2}]);
  assert.deepEqual(r,{ok:true,productos:[{id:1,estado:"ACTIVO",stock:0}]});
});
