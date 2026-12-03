// TAOS Nube · Formulario de salida del piloto: 3 preguntas cortas
import { redirect } from "next/navigation";
import { esNube } from "@/lib/modo";
import { enviarSalida } from "@/lib/piloto-acciones";

export const dynamic = "force-dynamic";

const PREGUNTAS = [
  ["por_que", "¿Por qué te vas (o por qué dejarías de usar TAOS)?"],
  ["falto", "¿Qué te faltó?"],
  ["gusto", "¿Qué te gustó?"],
] as const;

export default async function Salida({ searchParams }: { searchParams: Promise<{ gracias?: string }> }) {
  if (!esNube()) redirect("/");
  const { gracias } = await searchParams;
  return (
    <div className="pila">
      <div className="titulo">
        <h1>Antes de irte</h1>
        <p>Tres preguntas, un minuto. No se guarda tu correo con tus respuestas.</p>
      </div>
      <section className="tarjeta">
        {gracias ? (
          <p className="aviso" style={{ margin: 0 }}>¡Gracias! Lo leemos todo. Si todavía quieres borrar tu cuenta, está en Menú › Tus datos.</p>
        ) : (
          <form action={enviarSalida} style={{ display: "grid", gap: 12 }}>
            {PREGUNTAS.map(([nombre, texto]) => (
              <label key={nombre} style={{ display: "grid", gap: 6 }}>
                {texto}
                <textarea name={nombre} maxLength={500} rows={3} />
              </label>
            ))}
            <button type="submit">Enviar</button>
          </form>
        )}
      </section>
    </div>
  );
}
