// TAOS Nube · Tu plan (Optimizador): hábitos y tareas que llevas, aviso ANTES de chocar y la prueba de Pro de 7 días.
// Fuera de Nube no aparece. Medicinas y sus avisos: siempre gratis.
import { BotonPrueba } from "./boton-prueba";
import { Suscribirme } from "./suscribirme";
import { Tarjeta } from "./componentes";
import { cargarDatos } from "@/lib/datos-usuario";
import { esNube } from "@/lib/modo";
import { esPiloto, pruebaDisponible } from "@/lib/piloto";
import { estadoDeUso, FUNCIONES_PRO, LIMITES, NOMBRE_RECURSO, planDe, usoDe, type NivelUso, type Plan, type Recurso } from "@/lib/planes";
import { cliente } from "@/lib/push";
import { usuarioDeSesion } from "@/lib/sesion-nube";
import { suscripcionDe } from "@/lib/suscripcion-servidor";

type Fila = { recurso: Recurso; usados: number; tope: number | null; quedan: number | null; nivel: NivelUso };

export async function planDelOptimizador(): Promise<{ plan: Plan; cuenta: string } | null> {
  if (!esNube()) return null;
  const cuenta = await usuarioDeSesion().catch(() => null);
  if (!cuenta) return null;
  return { plan: planDe(await suscripcionDe(cliente(), cuenta).catch(() => null)), cuenta };
}

async function datos(): Promise<{ plan: Plan; filas: Fila[]; prueba: boolean } | null> {
  const p = await planDelOptimizador();
  if (!p) return null;
  const uso = usoDe(await cargarDatos().catch(() => ({})));
  const filas = (Object.keys(LIMITES.gratis) as Recurso[]).map((r) => ({ recurso: r, usados: uso[r], ...estadoDeUso(p.plan, r, uso[r]) }));
  return { plan: p.plan, filas, prueba: p.plan === "gratis" && (await pruebaDisponible(cliente(), p.cuenta)) };
}

const frase = (f: Fila) => {
  const [uno, varios] = NOMBRE_RECURSO[f.recurso];
  if (f.tope === null) return `${f.usados} ${f.usados === 1 ? uno : varios} · sin límite`;
  return `${f.usados} de ${f.tope} ${varios}${f.nivel === "lleno" ? " · llegaste al límite" : f.nivel === "cerca" ? ` · te ${f.quedan === 1 ? "queda" : "quedan"} ${f.quedan}` : ""}`;
};

export function Ofertas({ prueba }: { prueba: boolean }) {
  if (prueba) return <BotonPrueba />;
  if (esPiloto()) return <p className="tenue" style={{ margin: 0, fontSize: 13 }}>Durante el piloto no se cobra nada. Ya usaste tu prueba de Pro.</p>;
  return <Suscribirme />;
}

export async function TuPlan() {
  const d = await datos();
  if (!d) return null;
  return (
    <Tarjeta titulo={`⭐ Tu plan: ${d.plan === "pro" ? "Pro" : "Gratis"}`} id="plan">
      <ul style={{ marginTop: 0 }}>
        {d.filas.map((f) => (
          <li key={f.recurso} className={f.nivel === "lleno" ? "error" : undefined}>
            {frase(f)}
          </li>
        ))}
        <li className="tenue">Medicinas y sus avisos: siempre gratis</li>
      </ul>
      {d.plan === "gratis" && (
        <>
          <p className="tenue" style={{ fontSize: 14 }}>Con Pro: {Object.values(FUNCIONES_PRO).join(" · ")}, y hábitos y tareas sin límite.</p>
          <Ofertas prueba={d.prueba} />
        </>
      )}
    </Tarjeta>
  );
}

export async function AvisoUso() {
  const d = await datos().catch(() => null);
  const cerca = d?.filas.filter((f) => f.nivel !== "ok") ?? [];
  if (!d || !cerca.length) return null;
  return (
    <div className="aviso" style={{ marginBottom: 12, display: "grid", gap: 8 }}>
      <span>{cerca.map(frase).join(" · ")}</span>
      {d.plan === "gratis" && <Ofertas prueba={d.prueba} />}
      <a href="/mas#plan" style={{ fontSize: 14 }}>
        Ver mi plan
      </a>
    </div>
  );
}

// Una pantalla que es de Pro: en Gratis se muestra el candado con la prueba
export async function CandadoPro({ funcion, children }: { funcion: keyof typeof FUNCIONES_PRO; children: React.ReactNode }) {
  const p = await planDelOptimizador();
  if (!p || p.plan === "pro") return <>{children}</>;
  const prueba = await pruebaDisponible(cliente(), p.cuenta);
  return (
    <main className="login">
      <div className="tarjeta" style={{ display: "grid", gap: 12, maxWidth: 420 }}>
        <h1 style={{ margin: 0, fontSize: 20 }}>🔒 Pro · {FUNCIONES_PRO[funcion]}</h1>
        <p className="tenue" style={{ margin: 0 }}>Es parte de TAOS Pro. Pruébalo 7 días gratis para usarlo.</p>
        <Ofertas prueba={prueba} />
        <a href="/" style={{ textAlign: "center", fontSize: 14 }}>
          Volver a Hoy
        </a>
      </div>
    </main>
  );
}
