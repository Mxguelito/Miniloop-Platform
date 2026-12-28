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
