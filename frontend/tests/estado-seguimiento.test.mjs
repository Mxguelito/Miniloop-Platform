import assert from "node:assert/strict";
import { test } from "node:test";
import { estadoSeguimiento, horaSeguimiento } from "../src/utils/estadoSeguimiento.ts";

test("el seguimiento automático no se anuncia cuando se interrumpe o finaliza", () => {
  assert.equal(estadoSeguimiento(true, false, false).tono, "automatico");
  assert.equal(estadoSeguimiento(true, true, false).tono, "interrumpido");
  assert.equal(estadoSeguimiento(false, false, false).tono, "finalizado");
  assert.equal(estadoSeguimiento(true, true, true).tono, "consultando");
  assert.equal(estadoSeguimiento(false, false, true).tono, "consultando");
});
test("la hora de consulta es compacta y no separa unidades ni a. m./p. m.", () => {
  assert.equal(horaSeguimiento(new Date(2026, 11, 25, 17, 8)), "17:08");
  assert.equal(horaSeguimiento(new Date(2026, 11, 25, 0, 5)), "00:05");
});
