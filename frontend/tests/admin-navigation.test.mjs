import {test} from "node:test";
import assert from "node:assert/strict";
import {adminGroups,adminGroupFor,adminStatusTone,directoryPage} from "../src/utils/adminNavigation.ts";
test("every admin destination belongs to exactly one area",()=>{
 const destinations=adminGroups.flatMap(g=>g.links);
 assert.equal(new Set(destinations.map(x=>x.path)).size,19);
 assert.equal(new Set(destinations.map(x=>x.id)).size,destinations.length);
 for(const g of adminGroups)for(const l of g.links)assert.equal(adminGroupFor(l.id).id,g.id);
 assert.equal(adminGroupFor("consorcios").id,"clientes");
 assert.equal(adminGroupFor("incidencias").id,"atencion");
 assert.equal(adminGroupFor("auditoria").id,"seguridad");
});
test("state tones distinguish pending, blocked, resolved and informational states",()=>{
 assert.equal(adminStatusTone("ABIERTA"),"warning");
 assert.equal(adminStatusTone("BLOQUEADA"),"danger");
 assert.equal(adminStatusTone("RESUELTA"),"success");
 assert.equal(adminStatusTone("EN_REVISION"),"info");
 assert.equal(adminStatusTone("UNKNOWN"),"neutral");
});
test("direct page jump handles 100,000 records without requesting all records",()=>{
 assert.equal(directoryPage("4000",100000,25),4000);
 for(const x of ["4001","0","-1","3.4","","1e3","Infinity"])assert.equal(directoryPage(x,100000,25),null);
 assert.equal(directoryPage("1",0,25),1);
 assert.equal(directoryPage("100001",10000000,25),null);
});
import {adminThemeFor,adminExactId} from "../src/utils/adminNavigation.ts";
test("identity colors distinguish consorcios, commerce, delivery and legal, independently from status",()=>{
 assert.equal(adminThemeFor("consorcios"),"community");
 assert.equal(adminThemeFor("repartidores"),"delivery");
 assert.equal(adminThemeFor("incidencias"),"delivery");
 assert.equal(adminThemeFor("comercios"),"commerce");
 assert.equal(adminThemeFor("auditoria"),"legal");
 assert.equal(adminStatusTone("PENDIENTE_PAGO"),"warning");
 assert.equal(adminStatusTone("CUENTA_INACTIVA"),"danger");
});
test("million records remain navigable; exact ID avoids a name scan",()=>{
 assert.equal(directoryPage("40000",1000000,25),40000);
 assert.equal(directoryPage("40001",1000000,25),null);
 assert.equal(adminExactId("#1000000"),1000000);
 assert.equal(adminExactId("123"),undefined);
 assert.equal(adminExactId("#2147483648"),undefined);
 assert.equal(adminExactId("#0"),undefined);
});
import {adminAuditCategory} from "../src/utils/adminNavigation.ts";
test("audit categories distinguish operational context and unknown events",()=>{
 assert.deepEqual(adminAuditCategory("ACCESO_CONFIRMADO"),{theme:"legal",label:"Seguridad de cuenta"});
 assert.equal(adminAuditCategory("DELIVERY_CERRAR_SIN_ACCION").theme,"delivery");
 assert.equal(adminAuditCategory("SOPORTE_RESOLVER").theme,"support");
 assert.equal(adminAuditCategory("DOCUMENTO_PUBLICADO").theme,"community");
 assert.equal(adminAuditCategory("PROPUESTA_PILOTO_ACEPTADA").theme,"finance");
 assert.equal(adminAuditCategory("DESCONOCIDA").theme,"platform");
});

test("new consortium events keep community identity separate from platform revenue",()=>{
 for(const action of ["CONSORCIO_CREADO","CONSORCIO_ZONA_VINCULADA","CONSORCIO_ZONA_DESVINCULADA","INGRESO_MANUAL_REGISTRADO","GASTO_REGISTRADO"]){
  assert.equal(adminAuditCategory(action).theme,"community");
 }
 assert.equal(adminAuditCategory("INGRESO_MANUAL_REGISTRADO").label,"Economía del consorcio");
});


test("Los cambios de perfil conservan una identidad propia",()=>{
 assert.deepEqual(adminAuditCategory("USUARIO_EMAIL_MODIFICADO"),{theme:"platform",label:"Perfil de cuenta"});
});

test("Las ventas presenciales tienen identidad comercial propia",()=>{
 for(const accion of ["VENTA_PRESENCIAL_CREADA","VENTA_PRESENCIAL_ANULADA"]){
   assert.deepEqual(adminAuditCategory(accion),{theme:"commerce",label:"Venta presencial"});
 }
});
