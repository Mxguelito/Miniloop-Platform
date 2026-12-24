import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepararRecompra} from '../src/utils/repetirCompra.ts';
const item=(id,cantidad=3,precio=10)=>({producto_id:id,cantidad,precio_unitario:precio,producto:{id,nombre:`Producto ${id}`}});
const producto=(id,stock=5,precio=12,comercio_id=1,estado='ACTIVO')=>({id,stock,precio,comercio_id,estado,nombre:`Producto ${id}`});
const pedido=(items,estado='ENTREGADO',comercio_id=1)=>({items,estado,comercio_id});
test('usa precio actual y limita cantidades, conserva faltantes y no muta el pedido',()=>{
 const p=pedido([item(1),item(2),item(3),item(4),item(5)]);const snapshot=JSON.stringify(p);
 const lineas=prepararRecompra(p,1,[producto(1,2),producto(2,0),producto(3,5,10,2),producto(4,5,10,1,'INACTIVO'),producto(5,5,10)]);
 assert.deepEqual(lineas.map(x=>x.cantidad),[2,0,0,0,3]);assert.equal(lineas[0].cambioPrecio,true);assert.equal(lineas[4].cambioPrecio,false);assert.equal(JSON.stringify(p),snapshot);
});
test('no permite repetir pedidos de otro comercio o no entregados',()=>{
 assert.deepEqual(prepararRecompra(pedido([item(1)],'PENDIENTE'),1,[producto(1)]),[]);
 assert.deepEqual(prepararRecompra(pedido([item(1)],'ENTREGADO',2),1,[producto(1)]),[]);
});
test('consolida items repetidos antes de limitar stock',()=>{
 const lineas=prepararRecompra(pedido([item(1),item(1)]),1,[producto(1,4)]);
 assert.equal(lineas.length,1);assert.equal(lineas[0].solicitada,6);assert.equal(lineas[0].cantidad,4);
});
