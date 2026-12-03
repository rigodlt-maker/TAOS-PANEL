"use server";
// TAOS Nube · Mis tareas: cada cambio se guarda con guardarDatos (versión + límite del plan revisados en el servidor)
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { guardarDatos, huellaDe } from "@/lib/guardar";
import { esNube } from "@/lib/modo";
import { agregarTarea, limpiarHechas, marcarTarea, quitarTarea, type Tarea } from "@/lib/tareas";

const opDe = (form: FormData) => {
  const id = String(form.get("op") ?? "");
  return /^[\w-]{8,64}$/.test(id) ? { id, huella: huellaDe([...form.entries()].filter(([k]) => k !== "op")) } : undefined;
};

async function cambiar(f: (t: Tarea[]) => Tarea[], form: FormData) {
  if (!esNube()) redirect("/tareas");
  let destino = "/tareas";
  try {
    await guardarDatos((datos) => ({ tareas: f((datos.tareas as Tarea[] | undefined) ?? []) }), opDe(form));
    revalidatePath("/", "layout");
  } catch (e) {
    destino = `/tareas?error=${encodeURIComponent(e instanceof Error ? e.message : String(e))}`;
  }
  redirect(destino);
}

export async function agregar(form: FormData) {
  await cambiar((t) => agregarTarea(t, String(form.get("texto") ?? "")), form);
}
export async function marcar(form: FormData) {
  await cambiar((t) => marcarTarea(t, String(form.get("id")), form.get("hecha") === "1"), form);
}
export async function quitar(form: FormData) {
  await cambiar((t) => quitarTarea(t, String(form.get("id"))), form);
}
export async function limpiar(form: FormData) {
  await cambiar(limpiarHechas, form);
}
