import {test} from "node:test";
import assert from "node:assert/strict";
import {ESTADOS_SOLICITUD, TIPOS_SOLICITUD, siguienteEstado, validarSolicitudFicticia} from "../src/utils/solicitudesLegales.ts";

test("el formulario admite únicamente correos de prueba y textos válidos", () => {
  const detalle = "Solicitud ficticia de acceso.";
  for (const dominio of ["com","net","org"]) assert.equal(validarSolicitudFicticia("demo@example."+dominio,detalle),true);
  for (const correo of ["real@example.invalid","demo@example.com.evil","demo@other.com","demo@@example.com","", "a".repeat(96)+"@example.com"]) {
    assert.equal(validarSolicitudFicticia(correo,detalle),false);
  }
  for (const texto of ["", "   ", "corto", "x".repeat(501), "Texto con control\x00ilegal"]) assert.equal(validarSolicitudFicticia("demo@example.com",texto),false);
  assert.equal(validarSolicitudFicticia(" demo@example.com "," Solicitud ficticia "),true);
});

test("solo se avanza en el orden previsto, sin reabrir estados cerrados", () => {
  assert.equal(siguienteEstado("RECIBIDA"),"EN_REVISION");
  assert.equal(siguienteEstado("EN_REVISION"),"CERRADA");
  assert.equal(siguienteEstado("CERRADA"),null);
  assert.equal(Object.keys(ESTADOS_SOLICITUD).length,3);
  assert.equal(Object.keys(TIPOS_SOLICITUD).length,6);
});
