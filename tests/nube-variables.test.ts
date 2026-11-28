// TAOS Nube · El Optimizador en Nube no pide ALLOWED_EMAIL (cada quien entra con su cuenta). Antes, sin esa variable,
// la conexión con la base fallaba y la entrada mostraba «Espera un momento» en cada intento, sin revisar la contraseña.
import assert from "node:assert/strict";
import { test } from "node:test";
import { variablesFaltantes } from "../lib/push";

test("Nube: con la URL y la llave secreta basta (sin ALLOWED_EMAIL); propia: sí la pide", () => {
  const antes = { ...process.env };
  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo.supabase.co";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_demo";
    delete process.env.ALLOWED_EMAIL;
    process.env.TAOS_MODO = "nube";
    assert.deepEqual(variablesFaltantes(), []);
    process.env.TAOS_MODO = "propia";
    assert.deepEqual(variablesFaltantes(), ["ALLOWED_EMAIL"]);
  } finally {
    process.env = antes;
  }
});
