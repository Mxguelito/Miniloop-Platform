import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filtrarComercios} from '../src/utils/filtrarComercios.ts';

const comercios=[
  {id:1,nombre:"Panadería Sol",categoria:"Panadería",direccion:"Av. Ficticia",zona_id:1},
  {id:2,nombre:"Almacén Plaza",categoria:"Almacén",direccion:"Calle Inventada",zona_id:2},
  {id:3,nombre:"Panadería Luna",categoria:"Panadería",direccion:"Calle Prueba",zona_id:2},
];
test('busca por nombre, categoría o dirección sin distinguir acentos ni mayúsculas',()=>{
  assert.deepEqual(filtrarComercios(comercios,"  PANADERIA ","","").map(c=>c.id),[1,3]);
  assert.deepEqual(filtrarComercios(comercios,"inventada","","").map(c=>c.id),[2]);
  assert.deepEqual(filtrarComercios(comercios,"almacen","","").map(c=>c.id),[2]);
});
test('combina categoría, zona y búsqueda sin inventar coincidencias',()=>{
  assert.deepEqual(filtrarComercios(comercios,"","Panadería","2").map(c=>c.id),[3]);
  assert.deepEqual(filtrarComercios(comercios,"sol","Panadería","2"),[]);
  assert.equal(filtrarComercios(comercios,"","","").length,3);
});
