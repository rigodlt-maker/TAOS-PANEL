// TAOS Nube · Mis tareas: lista propia (sin Google), con sugerencias por tema cuando está vacía o casi vacía
import { randomUUID } from "node:crypto";
import { cargarDatos } from "@/lib/datos-usuario";
import { SUGERENCIAS, pendientes, type Tarea } from "@/lib/tareas";
import { agregar, limpiar, marcar, quitar } from "./acciones";

const Op = () => <input type="hidden" name="op" value={randomUUID()} />;

export async function MisTareas({ error }: { error?: string }) {
  const lista = ((await cargarDatos()).tareas as Tarea[] | undefined) ?? [];
  const abiertas = lista.filter((t) => !t.hecha);
  const hechas = lista.filter((t) => t.hecha);
  const ya = new Set(abiertas.map((t) => t.texto.toLowerCase()));
  return (
    <div className="pila">
      <div className="titulo">
        <h1>Mis tareas</h1>
        <p>{pendientes(lista) ? `${pendientes(lista)} pendientes` : "Sin pendientes"}</p>
      </div>
      {error && <p className="error">{error.slice(0, 300)}</p>}
      <section className="tarjeta">
        <form action={agregar} style={{ display: "flex", gap: 8 }}>
          <Op />
          <input name="texto" maxLength={120} required placeholder="Nueva tarea: pagar la luz, llamar al doctor…" aria-label="Nueva tarea" style={{ flex: 1, minWidth: 0 }} />
          <button type="submit">Agregar</button>
        </form>
        {abiertas.length > 0 && (
          <ul style={{ marginTop: 12 }}>
            {abiertas.map((t) => (
              <li key={t.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <form action={marcar} style={{ flex: 1 }}>
                  <Op />
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="hecha" value="1" />
                  <button type="submit" className="boton secundario" style={{ width: "100%", justifyContent: "flex-start", textAlign: "left" }}>
                    ⬜ {t.texto}
                  </button>
                </form>
                <form action={quitar}>
                  <Op />
                  <input type="hidden" name="id" value={t.id} />
                  <button type="submit" aria-label={`Quitar ${t.texto}`} className="boton secundario" style={{ minWidth: 48 }}>
                    ✕
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
      {abiertas.length < 3 && (
        <section className="tarjeta">
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Ideas para empezar</h2>
          <p className="tenue" style={{ marginTop: 0, fontSize: 14 }}>Toca una para agregarla; después la puedes quitar.</p>
          {SUGERENCIAS.map((g) => (
            <div key={g.tema} style={{ marginBottom: 12 }}>
              <p style={{ margin: "8px 0", fontWeight: 600 }}>
                {g.icono} {g.tema}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {g.tareas
                  .filter((x) => !ya.has(x.toLowerCase()))
                  .map((x) => (
                    <form key={x} action={agregar}>
                      <Op />
                      <input type="hidden" name="texto" value={x} />
                      <button type="submit" className="boton secundario" style={{ minHeight: 44, fontSize: 14 }}>
                        + {x}
                      </button>
                    </form>
                  ))}
              </div>
            </div>
          ))}
        </section>
      )}
      {hechas.length > 0 && (
        <section className="tarjeta">
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Hechas ✓</h2>
          <ul>
            {hechas.map((t) => (
              <li key={t.id}>
                <form action={marcar}>
                  <Op />
                  <input type="hidden" name="id" value={t.id} />
                  <input type="hidden" name="hecha" value="0" />
                  <button type="submit" className="boton secundario" style={{ width: "100%", justifyContent: "flex-start", textDecoration: "line-through", opacity: 0.7 }}>
                    ✅ {t.texto}
                  </button>
                </form>
              </li>
            ))}
          </ul>
          <form action={limpiar}>
            <Op />
            <button type="submit" className="boton secundario" style={{ marginTop: 8 }}>
              Limpiar las hechas
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
