// TAOS Nube · Piloto: «usó la app hoy» (una vez al día por cuenta, sin correo ni nombre). No muestra nada.
import { esNube } from "@/lib/modo";
import { registrarActividad } from "@/lib/piloto";
import { cliente } from "@/lib/push";
import { usuarioDeSesion } from "@/lib/sesion-nube";

export async function Actividad() {
  if (!esNube()) return null;
  const cuenta = await usuarioDeSesion().catch(() => null);
  if (cuenta) await registrarActividad(cliente, cuenta);
  return null;
}
