// TAOS Nube · Planes del Optimizador: 5 hábitos y 15 tareas pendientes en Gratis; solo cuenta lo que AUMENTA por encima
// del tope (quitar, palomear o editar siempre se puede); medicinas sin límite; resumen de mañana/noche solo a Pro.
import assert from "node:assert/strict";
import { test } from "node:test";
import { estadoDeUso, limiteSuperado, mensajeDeLimite, planDe, usoDe } from "../lib/planes";
import { agregarTarea, limpiarHechas, marcarTarea, pendientes, quitarTarea, SUGERENCIAS, type Tarea } from "../lib/tareas";

const habitos = (n: number) => ({ lista: Array.from({ length: n }, (_, i) => ({ id: `h${i}`, nombre: `H${i}`, icono: "✅" })), hechos: {} });
const tareas = (n: number, hechas = 0): Tarea[] => Array.from({ length: n + hechas }, (_, i) => ({ id: `t${i}`, texto: `T${i}`, hecha: i >= n, creada: "2026-12-01" }));

test("plan: Pro con activa/gracia/cancelada vigente; lo demás, Gratis", () => {
  assert.equal(planDe(null), "gratis");
  assert.equal(planDe({ estado: "activa", vence: null }), "pro");
  assert.equal(planDe({ estado: "cancelada", vence: "2099-01-01T00:00:00Z" }), "pro");
});

test("hábitos: el 6º se rechaza en Gratis; quitar o palomear siempre se puede; Pro sin límite", () => {
  assert.equal(limiteSuperado({ habitos: habitos(4) }, { habitos: habitos(5) }, "gratis"), null);
  assert.equal(limiteSuperado({ habitos: habitos(5) }, { habitos: habitos(6) }, "gratis"), "habitos");
  assert.equal(limiteSuperado({ habitos: habitos(8) }, { habitos: habitos(7) }, "gratis"), null); // tenía 8 (era Pro): quitar sí
  assert.equal(limiteSuperado({ habitos: habitos(8) }, { habitos: habitos(8) }, "gratis"), null); // palomear sí
  assert.equal(limiteSuperado({ habitos: habitos(5) }, { habitos: habitos(9) }, "pro"), null);
  assert.equal(limiteSuperado({ habitos: habitos(5) }, { medicinas: { lista: [1, 2, 3, 4, 5, 6, 7] } }, "gratis"), null); // medicinas: siempre
});

test("tareas: 15 pendientes en Gratis (las hechas no cuentan)", () => {
  assert.equal(limiteSuperado({ tareas: tareas(14) }, { tareas: tareas(15) }, "gratis"), null);
  assert.equal(limiteSuperado({ tareas: tareas(15) }, { tareas: tareas(16) }, "gratis"), "tareas");
  assert.equal(limiteSuperado({ tareas: tareas(15, 9) }, { tareas: tareas(15, 10) }, "gratis"), null);
  assert.deepEqual(usoDe({ tareas: tareas(3, 4), habitos: habitos(2) }), { habitos: 2, tareas: 3 });
  assert.match(mensajeDeLimite("tareas"), /15 tareas pendientes/);
});

test("avisos antes de chocar: 4 de 5 hábitos y 14 de 15 tareas = «cerca»", () => {
  assert.equal(estadoDeUso("gratis", "habitos", 3).nivel, "ok");
  assert.equal(estadoDeUso("gratis", "habitos", 4).nivel, "cerca");
  assert.equal(estadoDeUso("gratis", "habitos", 5).nivel, "lleno");
  assert.equal(estadoDeUso("gratis", "tareas", 13).nivel, "ok");
  assert.equal(estadoDeUso("gratis", "tareas", 14).nivel, "cerca");
  assert.equal(estadoDeUso("pro", "tareas", 99).nivel, "ok");
});

test("Mis tareas: agregar (sin vacías ni repetidas), palomear, quitar y limpiar las hechas; sugerencias por tema", () => {
  let l: Tarea[] = [];
  l = agregarTarea(l, "  Pagar   la luz ", "2026-12-03T10:00:00Z", "a");
  l = agregarTarea(l, "pagar la luz", undefined, "b"); // repetida
  l = agregarTarea(l, "   ", undefined, "c"); // vacía
  l = agregarTarea(l, "x".repeat(300), "2026-12-03T10:01:00Z", "d");
  assert.deepEqual(l.map((t) => t.id), ["d", "a"]);
  assert.equal(l[1].texto, "Pagar la luz");
  assert.equal(l[0].texto.length, 120);
  l = marcarTarea(l, "a", true, "2026-12-03T11:00:00Z");
  assert.equal(pendientes(l), 1);
  assert.deepEqual(limpiarHechas(l).map((t) => t.id), ["d"]);
  assert.deepEqual(quitarTarea(l, "d").map((t) => t.id), ["a"]);
  assert.ok(SUGERENCIAS.length >= 4 && SUGERENCIAS.every((g) => g.tareas.length >= 3));
});

test("el resumen de mañana y noche solo va a Pro (el despertador de medicinas no usa esto)", async () => {
  const { usuariosDeLaRonda } = await import("../lib/usuarios-nube");
  const listar = async () => [
    { id: "pro", email: "p@demo.mx", email_confirmed_at: "2026-11-01" },
    { id: "gratis", email: "g@demo.mx", email_confirmed_at: "2026-11-01" },
  ];
  const proDe = async (ids: string[]) => new Set(ids.filter((i) => i === "pro"));
  assert.deepEqual(await usuariosDeLaRonda({ nube: true, listar, proDe, soloPro: true }), ["pro"]);
  assert.deepEqual(await usuariosDeLaRonda({ nube: true, listar, proDe }), ["pro", "gratis"]);
});
