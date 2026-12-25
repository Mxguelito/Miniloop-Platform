import {test} from "node:test";
import assert from "node:assert/strict";
import {activityKey,unseen,changed,countArea,worldForPath} from "../src/utils/activity.ts";
const pending={area:"comercio",clave:"venta:1",version:"PENDIENTE",titulo:"Pedido",detalle:"",ruta:"/mis-comercios/1/pedidos/1",accion:true,contexto:1};
const news={...pending,clave:"solicitud:1",area:"consorcio",accion:false,contexto:2};
test("un aviso visto no oculta una acción aún pendiente",()=>{
  const seen=new Set([activityKey(pending),activityKey(news)]);
  assert.equal(unseen([pending,news],seen).length,0);
  assert.equal(countArea([pending,news],seen,"comercio",1),1);
  assert.equal(countArea([pending,news],seen,"comercio",2),0);
  assert.equal(countArea([pending,news],seen,"consorcio"),0);
});
test("cambio real de estado vuelve a ser nuevo y no se repite el mismo",()=>{
  const seen=new Set([activityKey(pending)]);
  assert.equal(changed([pending],seen).length,0);
  const update={...pending,version:"PREPARANDO"};
  assert.deepEqual(changed([update],seen),[update]);
  assert.deepEqual(unseen([update],seen),[update]);
});
test("identidad por área sin coincidir rutas públicas o prefijos incorrectos",()=>{
  for(const [path,world] of [["/comercios/5","comercio"],["/mis-comercios/1/pedidos","comercio"],["/mis-pedidos/1","pedidos"],["/consorcios/5/cuentas-corrientes","consorcio"],["/delivery/activar","delivery"],["/admin/zonas","admin"],["/soluciones/consorcios","inicio"],["/delivery-falso","inicio"]])assert.equal(worldForPath(path),world);
});
test("un pedido en curso sigue visible después de leer el aviso",()=>{
  const item={...pending,area:"pedidos",accion:false,seguimiento:true};
  assert.equal(countArea([item],new Set([activityKey(item)]),"pedidos"),1);
});

test("only a new incoming merchant order triggers the sale sound",async()=>{
  const {isIncomingSale}=await import("../src/utils/activity.ts");
  const item={id:1,area:"comercio",titulo:"Pedido #42",detalle:"Estado: PENDIENTE",ruta:"/mis-comercios/1/pedidos/42",creada_en:"",leida:false};
  assert.equal(isIncomingSale(item),true);
  assert.equal(isIncomingSale({...item,area:"pedidos"}),false);
  assert.equal(isIncomingSale({...item,detalle:"Estado: LISTO"}),false);
  assert.equal(isIncomingSale({...item,titulo:"Entrega de pedido #42"}),false);
});

test("la bandeja prioriza tareas pendientes antes que el historial sin leer",async()=>{
  const {initialActivityView}=await import("../src/utils/activity.ts");
  assert.equal(initialActivityView(2,10),"current");
  assert.equal(initialActivityView(0,10),"history");
  assert.equal(initialActivityView(0,0),"current");
});
test("el filtro sirve tanto para novedades operativas como para movimientos históricos",async()=>{
  const {filterActivity}=await import("../src/utils/activity.ts");
  const events=[{id:1,area:"comercio"},{id:2,area:"pedidos"},{id:3,area:"consorcio"}];
  assert.deepEqual(filterActivity(events,"consorcio"),[events[2]]);
  assert.deepEqual(filterActivity(events,"todo"),events);
  assert.deepEqual(filterActivity(events,"delivery"),[]);
  assert.deepEqual(filterActivity([pending,news],"comercio"),[pending]);
});
test("las acciones vistas siguen primero y las listas originales no se modifican",async()=>{
  const {operationalActivity}=await import("../src/utils/activity.ts");
  const recent={...news,clave:"aviso:2"};
  const original=[news,recent,pending];
  const seen=new Set([activityKey(news),activityKey(pending)]);
  assert.deepEqual(operationalActivity(original,seen,"todo"),[pending,recent,news]);
  assert.deepEqual(operationalActivity(original,seen,"consorcio"),[recent,news]);
  assert.deepEqual(original,[news,recent,pending]);
});

test("Actividad no tapa el formulario de alta de productos",async()=>{
  const {activityInMerchantHeader}=await import("../src/utils/activity.ts");
  assert.equal(activityInMerchantHeader("/mis-comercios/5/productos"),true);
  assert.equal(activityInMerchantHeader("/comercios/5"),true);
  assert.equal(activityInMerchantHeader("/comercios"),true);
  assert.equal(activityInMerchantHeader("/mis-comercios/5"),true);
  assert.equal(activityInMerchantHeader("/mis-comercios/5/pedidos/1"),true);
  assert.equal(activityInMerchantHeader("/mis-comercios/5/pedidos"),true);
  assert.equal(activityInMerchantHeader("/mis-pedidos/1"),true);
});
