import { esNube } from "@/lib/modo";
import { MisTareas } from "./mis-tareas";
import { fechaLarga, fechaLocal } from "@/lib/fechas";
import { cargarTareas } from "@/lib/panel";
import { ErrorSeccion } from "../../error-seccion";

export const dynamic = "force-dynamic";

export default async function Tareas({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  // Nube: sin Google Tasks; tu lista propia con sugerencias (Gratis hasta 15 pendientes)
  if (esNube()) return <MisTareas error={(await searchParams).error} />;
  const tareas = await cargarTareas();
  const hoy = fechaLocal();
  return (
    <div className="pila">
      <div className="titulo">
        <h1>Tareas</h1>
        <p>{tareas.ok ? `${tareas.datos.length} pendientes` : "Google Tasks"}</p>
      </div>
      <section className="tarjeta">
        {!tareas.ok ? (
          <ErrorSeccion error={tareas.error} detalle={tareas.detalle} />
        ) : tareas.datos.length === 0 ? (
          <p className="tenue">No tienes tareas pendientes. 🎉</p>
        ) : (
          <ul>
            {tareas.datos.map((t, i) => (
              <li key={i}>
                <div>{t.titulo}</div>
                {t.vence && <div className={t.vence < hoy ? "vencida" : "tenue"} style={{ fontSize: 13 }}>{fechaLarga(t.vence)}</div>}
              </li>
            ))}
          </ul>
        )}
      </section>
      <a className="boton secundario" href="https://tasks.google.com" target="_blank">
        Abrir Google Tasks
      </a>
    </div>
  );
}
