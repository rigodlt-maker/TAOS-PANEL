import { fraseDelDia } from "@/lib/calma";
import { fechaLocal } from "@/lib/fechas";
import { SesionCalma } from "./sesion";
import { CandadoPro } from "../plan-uso";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sesión de calma" };

export default function Calma() {
  return (
    <CandadoPro funcion="calma">
      <SesionCalma frase={fraseDelDia(fechaLocal())} />
    </CandadoPro>
  );
}
