import { test } from "node:test";
import assert from "node:assert/strict";
import { regresoCentroLegal } from "../src/utils/regresoCentroLegal.ts";

test("el centro legal sigue siendo público aunque exista estado de navegación anterior", () => {
  for (const token of [null, ""]) {
    assert.equal(regresoCentroLegal(token, {returnToProfile: true}).ruta, "/");
  }
});

test("desde el perfil se regresa al perfil cuando se conserva la sesión", () => {
  assert.deepEqual(regresoCentroLegal("test-token", {returnToProfile: true}), {
    ruta:"/perfil", etiqueta:"Mi perfil", volver:"Volver a mi perfil"
  });
});

test("con sesión, desde otras entradas se vuelve a la cuenta sin redirecciones arbitrarias", () => {
  for (const state of [null, undefined, "https://otro.example", {}, {returnToProfile: false}, {returnToProfile: "true"}, {returnTo: "//otro.example"}]) {
    assert.equal(regresoCentroLegal("test-token", state).ruta, "/app");
  }
});
