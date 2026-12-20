import { Reintentar } from "@/app/reintentar";
import { headers } from "next/headers";
import { esDemo } from "@/lib/demo";
import { googleConfigurado, refreshGuardado, urlRegreso } from "@/lib/google-cuenta";
import { preferencias } from "@/lib/preferencias";
import { lugaresConEnlaces } from "@/lib/lugares";
import { cargarClima, cargarNoticias } from "@/lib/panel";
import { AvisosPush } from "../../avisos-push";
import { TamanoLetra } from "../../tamano-letra";
import { Tarjeta } from "../../componentes";
import { BarraBuscar } from "../../buscador";
import { ErrorSeccion } from "../../error-seccion";
import { alternarResumenCorreo } from "./acciones";

export const dynamic = "force-dynamic";

export default async function Mas({ searchParams }: { searchParams: Promise<{ google?: string; resumen?: string }> }) {
  const { google, resumen } = await searchParams;
  const [clima, noticias, lugares, { ciudad: CIUDAD, resumenCorreo }, refresh] = await Promise.all([cargarClima(), cargarNoticias(), lugaresConEnlaces(), preferencias(), refreshGuardado().catch(() => null)]);
  const h = await headers();
  const regreso = urlRegreso(`${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`);
  const urlTransito = `https://www.google.com/maps/@${CIUDAD.lat},${CIUDAD.lon},11z/data=!5m1!1e1`;
  return (
    <div className="pila">
      <div className="titulo">
        <h1>Más</h1>
      </div>
      <BarraBuscar />

      <a className="boton" href="/habitos">
        🌱 Mis hábitos y rachas
      </a>
      <a className="boton" href="/medicinas">
        💊 Mis medicinas y suplementos
      </a>
      <a className="boton secundario" href="/ajustes">
        ⚙️ Ajustes: nombre, ciudad y lugares
      </a>

      {!esDemo() && (
        <Tarjeta titulo="🔗 Google: agenda, correo y tareas" id="google">
          {google === "ok" && <p className="aviso">✅ ¡Listo! Tu cuenta de Google quedó conectada.</p>}
          {google && google !== "ok" && <p className="error">⚠️ {google}</p>}
          {!googleConfigurado() ? (
            <>
              <p className="tenue" style={{ fontSize: 14, marginTop: 0 }}>
                Falta un paso de una sola vez: sigue el anexo de Google de la guía. Cuando te pida la «URI de redireccionamiento autorizada», copia esta:
              </p>
              <p style={{ wordBreak: "break-all", fontFamily: "monospace", fontSize: 13 }}>{regreso}</p>
            </>
          ) : (
            <>
              <p className="tenue" style={{ fontSize: 14, marginTop: 0 }}>
                {refresh ? "✅ Conectado. Si cambias de cuenta o deja de cargar tu agenda, vuelve a conectar." : "Toca el botón, elige tu cuenta y acepta los permisos."}
              </p>
              <a className={refresh ? "boton secundario" : "boton"} href="/api/google/conectar">
                {refresh ? "Volver a conectar" : "Conectar con Google"}
              </a>
              <p className="tenue" style={{ fontSize: 12, wordBreak: "break-all" }}>URI de redireccionamiento: {regreso}</p>
            </>
          )}
        </Tarjeta>
      )}

      <Tarjeta titulo="🔔 Notificaciones en el celular" id="avisos">
        <p className="tenue" style={{ fontSize: 14, marginTop: 0 }}>
          En la mañana, tus eventos y tareas del día; en la noche, lo que tienes mañana. Actívalas en cada celular donde las quieras.
        </p>
        <AvisosPush />
      </Tarjeta>

      <a href="/sugerencias" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, minHeight: 56, padding: "12px 16px", marginBottom: 16, borderRadius: 16, border: "1px solid rgba(212,175,55,.6)", background: "#151515", color: "#fff", textDecoration: "none" }}>
        <span>
          <strong style={{ display: "block" }}>💬 Enviar una sugerencia</strong>
          <span className="tenue" style={{ fontSize: 12 }}>Ideas, fallas o mejoras: llegan directo al equipo de TAOS</span>
        </span>
        <span style={{ color: "#d4af37" }}>›</span>
      </a>
      <Tarjeta titulo="🔠 Pantalla" id="pantalla">
        <p className="tenue" style={{ fontSize: 14, marginTop: 0 }}>
          Tamaño de la letra en este celular.
        </p>
        <TamanoLetra />
        <a href="/?recorrido=1" style={{ display: "block", marginTop: 12, textAlign: "center", fontSize: 14 }}>
          Ver el tutorial otra vez
        </a>
        {/* Lo calcula scripts/integridad.cjs al publicar: sirve para soporte (pide captura de esta línea) */}
        {process.env.NEXT_PUBLIC_TAOS_MODIFICADA && (
          <p className="tenue" style={{ fontSize: 12, textAlign: "center", margin: "4px 0 0" }}>
            {process.env.NEXT_PUBLIC_TAOS_MODIFICADA === "1" ? "Versión modificada · sin soporte de TAOS" : "Versión original de TAOS ✓"}
          </p>
        )}
      </Tarjeta>

      <Tarjeta titulo="📍 Mis lugares" extra={<a href={urlTransito} target="_blank">Tráfico</a>}>
        <ul>
          {lugares.map((l) => (
            <li key={l.nombre} className="lugar">
              <span className="recorte" style={{ fontSize: 15 }}>
                {l.icono} {l.nombre}
              </span>
              <span className="acciones">
                <a href={l.mapa} target="_blank">Mapa</a>
                <a className="boton chico" href={l.ruta} target="_blank">Ir</a>
              </span>
            </li>
          ))}
        </ul>
      </Tarjeta>

      <Tarjeta titulo={`🌤️ Clima en ${CIUDAD.nombre}`}>
        {clima.ok ? (
          <ul>
            {clima.datos.dias.map((d, i) => (
              <li key={d.fecha}>
                <strong>{i === 0 ? "Hoy" : "Mañana"}</strong> {d.icono} {d.min}° – {d.max}°
                <span className="tenue"> · lluvia {d.lluvia}%</span>
              </li>
            ))}
          </ul>
        ) : (
          <>
            <ErrorSeccion error={clima.error} detalle={clima.detalle} />
            <Reintentar />
          </>
        )}
      </Tarjeta>

      <Tarjeta titulo="📰 Noticias">
        {!noticias.ok ? (
          <>
            <ErrorSeccion error={noticias.error} detalle={noticias.detalle} />
            <Reintentar />
          </>
        ) : (
          <ul>
            {noticias.datos.slice(0, 5).map((n, i) => (
              <li key={i}>
                <a href={n.enlace} target="_blank" style={{ color: "var(--texto)" }}>{n.titulo}</a>
                <div className="tenue" style={{ fontSize: 13 }}>{n.fuente}</div>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <Tarjeta titulo="✉️ Resumen por correo" id="resumen">
        {resumen === "ok" && <p className="aviso">✅ Listo: el resumen automático quedó {resumenCorreo ? "activado" : "desactivado"}.</p>}
        {resumen && resumen !== "ok" && <p className="error">⚠️ {resumen}</p>}
        <p className="tenue" style={{ marginTop: 0 }}>
          {resumenCorreo
            ? "Te llega solo a las 8:00 a.m. y 8:00 p.m. Si lo quieres ahora:"
            : "El resumen automático está desactivado: no te llega a las 8:00 a.m. ni a las 8:00 p.m. Puedes pedirlo cuando quieras:"}
        </p>
        <div className="botones">
          <a className="boton" href="/api/resumen?momento=manana">Enviar el de la mañana</a>
          <a className="boton secundario" href="/api/resumen?momento=noche">Enviar el de la noche</a>
        </div>
        {!esDemo() && (
          <form action={alternarResumenCorreo} style={{ marginTop: 12, display: "grid" }}>
            <button type="submit" className="boton secundario">
              {resumenCorreo ? "Desactivar el resumen automático" : "Activar el resumen automático"}
            </button>
          </form>
        )}
      </Tarjeta>
    </div>
  );
}
