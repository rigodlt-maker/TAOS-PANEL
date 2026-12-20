"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { guardarResumenCorreo, preferencias } from "@/lib/preferencias";

// Apaga o enciende el resumen automático por correo (8:00 a.m. y 8:00 p.m.); pedirlo a mano sigue funcionando
export async function alternarResumenCorreo() {
  let destino = "/mas?resumen=ok#resumen";
  try {
    const p = await preferencias();
    await guardarResumenCorreo(!p.resumenCorreo);
    revalidatePath("/", "layout");
  } catch (e) {
    destino = `/mas?resumen=${encodeURIComponent(e instanceof Error ? e.message : String(e))}#resumen`;
  }
  redirect(destino);
}
