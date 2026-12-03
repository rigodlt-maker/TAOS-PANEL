// TAOS Nube · Planes Gratis y Pro del Optimizador de Vida (freemium aprobado por Rigo). Reglas puras, sin red.
// Gratis: 5 hábitos y 15 tareas pendientes. Pro: hábitos y tareas sin límite, resumen de mañana y noche al celular y
// Sesión de calma. Medicinas y sus avisos: SIEMPRE gratis (un aviso no garantiza la toma; es solo un recordatorio).
// Los hábitos y las tareas viven en tus ajustes (panel_config.datos): el límite se revisa al guardar, en el servidor,
// sobre la versión que se está guardando (panel_guardar rechaza si otro guardado llegó antes).
import { puedeEscribir, type Suscripcion } from "./suscripcion";
import { pendientes, type Tarea } from "./tareas";

export type Plan = "gratis" | "pro";
export const planDe = (s: Suscripcion | null, ahora = Date.now()): Plan => (puedeEscribir(s, ahora) ? "pro" : "gratis");

export const LIMITES = {
  gratis: { habitos: 5, tareas: 15 },
  pro: { habitos: null, tareas: null },
} as const satisfies Record<Plan, Record<string, number | null>>;
export type Recurso = keyof typeof LIMITES.gratis;

export const FRASES: Record<Recurso, string> = {
  habitos: "En Gratis llevas hasta 5 hábitos. Con Pro, todos los que quieras.",
  tareas: "En Gratis tienes hasta 15 tareas pendientes (las que ya hiciste no cuentan). Con Pro, sin límite.",
};
export const NOMBRE_RECURSO: Record<Recurso, [string, string]> = { habitos: ["hábito", "hábitos"], tareas: ["tarea pendiente", "tareas pendientes"] };

export const FUNCIONES_PRO = {
  resumen: "Resumen de la mañana y de la noche en tu celular",
  calma: "Sesión de calma",
} as const;
export type FuncionPro = keyof typeof FUNCIONES_PRO;

export const mensajeDeLimite = (r: Recurso) => `🔒 Llegaste al límite. ${FRASES[r]} Puedes probar Pro 7 días gratis en Menú › Tu plan.`;

const cuenta = (datos: Record<string, unknown>, r: Recurso): number => {
  if (r === "habitos") return ((datos.habitos as { lista?: unknown[] } | undefined)?.lista ?? []).length;
  return pendientes((datos.tareas as Tarea[] | undefined) ?? []);
};

export const usoDe = (datos: Record<string, unknown>): Record<Recurso, number> => ({ habitos: cuenta(datos, "habitos"), tareas: cuenta(datos, "tareas") });

// ¿Este guardado pasa un límite? Solo cuenta si AUMENTA por encima del tope: quitar, palomear o editar lo que ya
// tenías siempre se puede (también si quedaste con más al dejar de pagar).
export function limiteSuperado(antes: Record<string, unknown>, cambios: Record<string, unknown>, plan: Plan): Recurso | null {
  for (const r of Object.keys(LIMITES.gratis) as Recurso[]) {
    if (!(r in cambios)) continue;
    const tope = LIMITES[plan][r];
    if (tope === null) continue;
    const despues = cuenta(cambios, r);
    if (despues > tope && despues > cuenta(antes, r)) return r;
  }
  return null;
}

export type NivelUso = "ok" | "cerca" | "lleno";
export function estadoDeUso(plan: Plan, recurso: Recurso, usados: number): { tope: number | null; quedan: number | null; nivel: NivelUso } {
  const tope = LIMITES[plan][recurso];
  if (tope === null) return { tope, quedan: null, nivel: "ok" };
  const quedan = Math.max(0, tope - usados);
  const nivel: NivelUso = quedan === 0 ? "lleno" : quedan <= Math.max(1, Math.floor(tope * 0.1)) ? "cerca" : "ok";
  return { tope, quedan, nivel };
}
