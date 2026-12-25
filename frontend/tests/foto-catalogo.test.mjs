import {test} from "node:test";
import assert from "node:assert/strict";
import {validarArchivoFoto,dimensionesFoto} from "../src/utils/fotoCatalogo.ts";
import {agruparCatalogo} from "../src/utils/agruparCatalogo.ts";
test("selección admite fotos comunes de iPhone y limita archivos grandes o ajenos",()=>{
  for(const [name,type] of [["p.jpg","image/jpeg"],["p.HEIC",""],["p.heif","image/heif"],["p.webp","image/webp"]]) assert.doesNotThrow(()=>validarArchivoFoto({name,type,size:8*1024*1024}));
  assert.throws(()=>validarArchivoFoto({name:"p.svg",type:"image/svg+xml",size:300}));
  assert.throws(()=>validarArchivoFoto({name:"p.jpg",type:"image/jpeg",size:26*1024*1024}));
  assert.throws(()=>validarArchivoFoto({name:"p.jpg",type:"image/jpeg",size:0}));
});
test("redimensiona manteniendo proporción y evita resoluciones excesivas",()=>{
  assert.deepEqual(dimensionesFoto(4032,3024),[720,540]);
  assert.deepEqual(dimensionesFoto(3024,4032),[540,720]);
  assert.deepEqual(dimensionesFoto(200,300),[200,300]);
  assert.throws(()=>dimensionesFoto(10000,10000));
});
test("separa comercios por ID incluso si tienen el mismo nombre y conserva el orden interno",()=>{
  const p=(id,comercio_id)=>({id,comercio_id,comercio:"Tienda",zona:"Centro"});
  const lista=[p(1,9),p(2,3),p(3,9)];
  assert.deepEqual(agruparCatalogo(lista).map(g=>[g.id,g.productos.map(p=>p.id)]),[[9,[1,3]],[3,[2]]]);
  assert.deepEqual(agruparCatalogo([]),[]);
});
