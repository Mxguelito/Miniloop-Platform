import {test} from "node:test";
import assert from "node:assert/strict";
import {deliveryListo} from "../src/utils/checkoutDelivery.ts";
const quote={disponible:true,zona_id:1,zona:"Zona ficticia",costo:"1500.00"};
test("delivery requiere cotización vigente, dirección y zona confirmada",()=>{
  assert.equal(deliveryListo(quote,"Destino ficticio",1,false),true);
  for(const [q,d,z,c] of [[null,"Destino",1,false],[{...quote,disponible:false},"Destino",1,false],[quote," ",1,false],[quote,"Destino",2,false],[quote,"Destino",null,false],[quote,"Destino",1,true],[{...quote,zona_id:null},"Destino",null,false],[{...quote,costo:"NaN"},"Destino",1,false]]) {
    assert.equal(deliveryListo(q,d,z,c),false);
  }
});
