"use client";
// TAOS Nube · «Probar Pro 7 días»: sin tarjeta ni cobro, una vez por cuenta; al terminar regresas a Gratis sin perder nada
import { useState, useTransition } from "react";
import { empezarPrueba } from "@/lib/piloto-acciones";

export function BotonPrueba() {
  const [mensaje, setMensaje] = useState<{ ok: boolean; mensaje: string } | null>(null);
  const [pendiente, iniciar] = useTransition();
  return (
    <div style={{ display: "grid", gap: 8 }}>
      <button
        type="button"
        disabled={pendiente || !!mensaje?.ok}
        onClick={() =>
          iniciar(async () => {
            const r = await empezarPrueba();
            setMensaje(r);
            if (r.ok) setTimeout(() => location.reload(), 1500);
          })
        }
      >
        {pendiente ? "Activando…" : "Probar Pro 7 días gratis"}
      </button>
      <p className="tenue" style={{ margin: 0, fontSize: 13 }}>Sin tarjeta y sin cobro. Al terminar regresas a Gratis y no se borra nada.</p>
      {mensaje && <p className={mensaje.ok ? "aviso" : "error"} style={{ margin: 0 }}>{mensaje.mensaje}</p>}
    </div>
  );
}
