"use client";

// Barra inferior y botón flotante, con el mismo estilo TAOS que Finanzas y Segundo Cerebro
import { CalendarDays, CalendarPlus, LayoutGrid, ListChecks, Mail, Pill, Sprout, Sun, type LucideIcon } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const SECCIONES = [
  { ruta: "/", nombre: "Hoy", icono: Sun },
  { ruta: "/agenda", nombre: "Agenda", icono: CalendarDays },
  { ruta: "/correo", nombre: "Correo", icono: Mail },
  { ruta: "/tareas", nombre: "Tareas", icono: ListChecks },
  { ruta: "/mas", nombre: "Menú", icono: LayoutGrid },
];
// Nube F2: sin Google, la barra lleva lo que sí está (hábitos y medicinas) en lugar de Agenda, Correo y Tareas
const SECCIONES_NUBE = [
  { ruta: "/", nombre: "Hoy", icono: Sun },
  { ruta: "/habitos", nombre: "Hábitos", icono: Sprout },
  { ruta: "/medicinas", nombre: "Medicinas", icono: Pill },
  { ruta: "/tareas", nombre: "Tareas", icono: ListChecks },
  { ruta: "/mas", nombre: "Menú", icono: LayoutGrid },
];

// Dentro del enlace: se ilumina en cuanto lo tocas, aunque la pantalla tarde en abrir
function Contenido({ icono: Icono, nombre, activa }: { icono: LucideIcon; nombre: string; activa: boolean }) {
  const { pending } = useLinkStatus();
  return (
    <span className={pending ? "abriendo contenido" : "contenido"}>
      <Icono size={24} strokeWidth={activa || pending ? 2.2 : 1.8} />
      {nombre}
    </span>
  );
}

export function Navegacion({ sinGoogle = false }: { sinGoogle?: boolean }) {
  const actual = usePathname();
  const activa = (ruta: string) => (ruta === "/" ? actual === "/" : actual.startsWith(ruta));
  // A1 (1.3.0): el botón flotante es siempre solo el ícono, para no tapar nada; en Medicinas no sale (tiene sus propios botones)
  return (
    <>
      {/* El botón de «Agregar un evento» abre Google Calendar: en Nube no sale */}
      {!sinGoogle && !actual.startsWith("/medicinas") && (
        <div className="fab-zona">
          <div>
            <a className="fab fab-solo" href="https://calendar.google.com/calendar/r/eventedit" target="_blank" data-recorrido="flotante" aria-label="Agregar un evento" title="Agregar un evento">
              <CalendarPlus size={24} strokeWidth={2.4} />
            </a>
          </div>
        </div>
      )}
      <nav className="barra" aria-label="Secciones">
        <ul>
          {(sinGoogle ? SECCIONES_NUBE : SECCIONES).map((s) => (
            <li key={s.ruta}>
              <Link href={s.ruta} aria-current={activa(s.ruta) ? "page" : undefined} data-recorrido={s.ruta}>
                <Contenido icono={s.icono} nombre={s.nombre} activa={activa(s.ruta)} />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
