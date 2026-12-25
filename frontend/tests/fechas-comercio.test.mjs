import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hoyComercial,sumarDias,periodoComercial,rangoComercialValido} from '../src/utils/fechasComercio.ts';
test('fecha comercial respeta el día argentino aunque UTC ya cambió',()=>{
 assert.equal(hoyComercial(new Date('2026-12-25T01:30:00Z')),'2026-12-24');
 assert.equal(hoyComercial(new Date('2026-12-25T03:30:00Z')),'2026-12-25');
});
test('períodos rápidos incluyen hoy y cruzan mes/año correctamente',()=>{
 assert.deepEqual(periodoComercial('2027-01-03','semana'),{desde:'2026-12-28',hasta:'2027-01-03'});
 assert.deepEqual(periodoComercial('2027-01-03','mes'),{desde:'2027-01-01',hasta:'2027-01-03'});
 assert.deepEqual(periodoComercial('2027-01-03','hoy'),{desde:'2027-01-03',hasta:'2027-01-03'});
});
test('rango de resumen respeta 90 días inclusivos, sin futuro ni fechas imposibles',()=>{
 assert.equal(rangoComercialValido('2026-01-01',sumarDias('2026-01-01',89),'2026-12-25'),true);
 assert.equal(rangoComercialValido('2026-01-01',sumarDias('2026-01-01',90),'2026-12-25'),false);
 assert.equal(rangoComercialValido('2026-12-25','2026-12-26','2026-12-25'),false);
 assert.equal(rangoComercialValido('2026-02-30','2026-03-01','2026-12-25'),false);
 assert.equal(rangoComercialValido('2026-12-25','2026-12-24','2026-12-25'),false);
});
import {activityInMerchantHeader} from '../src/utils/activity.ts';
test('las pantallas de formularios y Mercado usan actividad integrada al encabezado',()=>{
 for(const path of ['/mis-comercios/7/ventas','/mis-comercios/7/promocion/','/mis-comercios/7/resumen','/mis-comercios/7','/comercios','/mis-comercios/7/pedidos','/comercios/7'])assert.equal(activityInMerchantHeader(path),true);
 for(const path of ['/dashboard','/consorcios/7'])assert.equal(activityInMerchantHeader(path),false);
});
