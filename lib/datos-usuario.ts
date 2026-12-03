// Tus ajustes completos (panel_config.datos) para mostrarlos: tareas y conteos del plan. Siempre con TU user_id.
import { cache } from "react";
import { esDemo } from "./demo";
import { cliente, pushConfigurado } from "./push";
import { usuarioActual } from "./usuario";

export const cargarDatos = cache(async (): Promise<Record<string, unknown>> => {
  if (esDemo() || !pushConfigurado()) return {};
  const { data, error } = await cliente().from("panel_config").select("datos").eq("user_id", await usuarioActual()).maybeSingle();
  if (error) throw new Error("No se pudieron leer tus datos. Intenta de nuevo en un momento.");
  return (data?.datos as Record<string, unknown> | null) ?? {};
});
