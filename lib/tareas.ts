// TAOS Nube · Mis tareas (lista propia del Optimizador; en Nube no hay Google Tasks). Reglas puras.
// Se guardan en tus ajustes (panel_config.datos.tareas). Las hechas se quedan palomeadas hasta que las limpias.
export type Tarea = { id: string; texto: string; hecha: boolean; creada: string; hecha_el?: string };

export const MAX_TEXTO = 120;
export const pendientes = (lista: Tarea[]) => lista.filter((t) => !t.hecha).length;

const idNuevo = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function agregarTarea(lista: Tarea[], texto: string, ahora = new Date().toISOString(), id = idNuevo()): Tarea[] {
  const limpio = texto.replace(/\s+/g, " ").trim().slice(0, MAX_TEXTO);
  if (!limpio || lista.some((t) => !t.hecha && t.texto.toLowerCase() === limpio.toLowerCase())) return lista;
  return [{ id, texto: limpio, hecha: false, creada: ahora }, ...lista];
}

export const marcarTarea = (lista: Tarea[], id: string, hecha: boolean, ahora = new Date().toISOString()): Tarea[] =>
  lista.map((t) => (t.id === id ? { ...t, hecha, hecha_el: hecha ? ahora : undefined } : t));

export const quitarTarea = (lista: Tarea[], id: string): Tarea[] => lista.filter((t) => t.id !== id);
export const limpiarHechas = (lista: Tarea[]): Tarea[] => lista.filter((t) => !t.hecha);

// Sugerencias por tema: se agregan con un toque (y se pueden editar o quitar después)
export const SUGERENCIAS: { tema: string; icono: string; tareas: string[] }[] = [
  { tema: "Casa", icono: "🏠", tareas: ["Pagar la luz", "Pagar el agua", "Pagar el internet", "Cambiar el filtro del agua", "Revisar el gas"] },
  { tema: "Trámites", icono: "📋", tareas: ["Renovar la licencia de manejo", "Verificación del auto", "Pagar la tenencia o refrendo", "Revisar que la INE esté vigente"] },
  { tema: "Salud", icono: "🩺", tareas: ["Agendar cita con el dentista", "Chequeo médico anual", "Surtir la receta"] },
  { tema: "Semana", icono: "🛒", tareas: ["Hacer el súper", "Lavar la ropa", "Planear las comidas de la semana"] },
];
