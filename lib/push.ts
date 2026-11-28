import { esNube } from "./modo";
import { createECDH, createHash, createHmac } from "node:crypto";
import { usuarioActual } from "./usuario";
import { esDemo } from "./demo";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { eventosDelDia } from "./agenda";
import { ZONA } from "./config";
import { horaLocal, sumarDias } from "./fechas";
import type { Evento, Tarea } from "./google";

// Lo que aparece en la notificación del celular. "etiqueta" hace que un aviso nuevo reemplace al anterior del mismo tema.
// imagen: foto grande en el aviso (Android) · acciones: botones del aviso · tomar: dirección que se llama al tocar "Ya me la tomé"
export type AvisoPush = { titulo: string; cuerpo: string; url?: string; etiqueta?: string; imagen?: string; acciones?: { action: string; title: string }[]; tomar?: string };
export type SuscripcionPush = { endpoint: string; p256dh: string; auth: string; dispositivo: string | null };

// El panel no tiene base de datos propia: los celulares suscritos se guardan en el Supabase compartido de las apps TAOS
const APP_PUSH = "panel";

// Se leen una por una (no en lista) para que Next.js las encuentre al publicar
export function variablesFaltantes(): string[] {
  const faltan: string[] = [];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) faltan.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!process.env.SUPABASE_SECRET_KEY?.trim()) faltan.push("SUPABASE_SECRET_KEY");
  // En TAOS Nube no hay «dueño» único (cada quien entra con su cuenta): ALLOWED_EMAIL no se usa ni se pide
  if (!esNube() && !process.env.ALLOWED_EMAIL?.trim()) faltan.push("ALLOWED_EMAIL");
  return faltan;
}

export const pushConfigurado = () => variablesFaltantes().length === 0;

// Llaves VAPID: se derivan de SUPABASE_SECRET_KEY igual que en Finanzas y Cerebro
export function llavesVapid(): { publica: string; privada: string } | null {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
    return { publica: process.env.VAPID_PUBLIC_KEY, privada: process.env.VAPID_PRIVATE_KEY };
  const base = process.env.SUPABASE_SECRET_KEY;
  return base ? llavesDesde(base) : null;
}

export function llavesDesde(base: string): { publica: string; privada: string } {
  // Casi nunca pasa, pero si los 32 bytes no son una llave P-256 válida se prueba con el siguiente número
  for (let i = 0; ; i++) {
    const privada = createHmac("sha256", base).update(`taos:vapid:${i}`).digest();
    try {
      const ecdh = createECDH("prime256v1");
      ecdh.setPrivateKey(privada);
      return { publica: ecdh.getPublicKey().toString("base64url"), privada: privada.toString("base64url") };
    } catch {
      continue;
    }
  }
}

// ---------- Suscripciones (con la llave secreta; el panel ya se protege con su contraseña) ----------

// Solo el dominio del proyecto: si se copió con una ruta (p. ej. ".../rest/v1/"), Supabase responde "Invalid path"
export function soloDominio(url: string): string {
  try {
    return new URL(url.trim()).origin;
  } catch {
    return url.trim();
  }
}

// En modo demostración (sin PANEL_PASSWORD) nunca se toca la base de datos real, aunque estén sus llaves en Vercel:
// así una app de anuncios o una instalación a medias no puede leer ni cambiar los datos de nadie.
export const MENSAJE_DEMO = "Estás en modo demostración: aquí no se guarda nada. Pon PANEL_PASSWORD en Vercel para usar tus datos.";

export function cliente() {
  if (esDemo()) throw new Error(MENSAJE_DEMO);
  if (!pushConfigurado()) throw new Error(`Falta en Vercel: ${variablesFaltantes().join(", ")}.`);
  return createClient(soloDominio(process.env.NEXT_PUBLIC_SUPABASE_URL!), process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
}

const g = globalThis as unknown as { __idDueno?: string };

// Id del dueño (el mismo usuario de Finanzas y Cerebro), a partir de ALLOWED_EMAIL
export async function idDelDueno(): Promise<string> {
  if (g.__idDueno) return g.__idDueno;
  const correo = process.env.ALLOWED_EMAIL!.trim().toLowerCase();
  for (let pagina = 1; pagina <= 10; pagina++) {
    const { data, error } = await cliente().auth.admin.listUsers({ page: pagina, perPage: 100 });
    if (error) throw new Error(error.message);
    const usuario = data.users.find((u) => u.email?.toLowerCase() === correo);
    if (usuario) return (g.__idDueno = usuario.id);
    if (data.users.length < 100) break;
  }
  throw new Error("Ese correo todavía no ha entrado a Finanzas ni una vez");
}

function revisar<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

export async function suscripciones(): Promise<SuscripcionPush[]> {
  return revisar(await cliente().from("push_subscriptions").select("endpoint, p256dh, auth, dispositivo").eq("user_id", await usuarioActual()).eq("app", APP_PUSH)) ?? [];
}

export async function guardarSuscripcion(s: SuscripcionPush) {
  // Si el mismo celular se vuelve a suscribir, se actualizan sus llaves
  revisar(await cliente().from("push_subscriptions").upsert({ ...s, user_id: await usuarioActual(), app: APP_PUSH }, { onConflict: "endpoint" }));
}

export async function borrarSuscripcion(endpoint: string) {
  // Nube F2: solo se puede quitar un celular TUYO (con el endpoint de otra persona no pasa nada)
  revisar(await cliente().from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", await usuarioActual()).eq("app", APP_PUSH));
}

// Manda el aviso a todos los celulares suscritos. Nunca lanza error: si falla, el correo sigue saliendo.
// aceptados[i] = a cuántos celulares llegó el aviso i (lo aceptó el servicio de avisos). 0 = no salió: se puede reintentar.
// "limite" evita saturar el celular con avisos del resumen; las medicinas mandan todos (ninguno se descarta en silencio).
// Respuestas del servicio de notificaciones que significan «esta suscripción ya no sirve»:
// 404/410 (desinstalaste la app o quitaste el permiso) y 403 (se hizo con otra llave: al abrir la app se renueva sola)
export const sinValidez = (codigo: number | undefined) => codigo === 404 || codigo === 410 || codigo === 403;

export async function enviarPush(avisos: AvisoPush | AvisoPush[], limite = 6): Promise<{ enviados: number; fallidos: number; aceptados: number[] }> {
  const lista = (Array.isArray(avisos) ? avisos : [avisos]).slice(0, limite);
  const llaves = llavesVapid();
  const resultado = { enviados: 0, fallidos: 0, aceptados: lista.map(() => 0) };
  if (!llaves || !lista.length || !pushConfigurado()) return resultado;
  const subs = await suscripciones().catch((e) => {
    console.error("Push:", e);
    return [];
  });
  const vapidDetails = { subject: `mailto:${process.env.ALLOWED_EMAIL?.trim() || "soluciones.taos@gmail.com"}`, publicKey: llaves.publica, privateKey: llaves.privada };
  for (const s of subs) {
    for (const [i, aviso] of lista.entries()) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(aviso), { vapidDetails, TTL: 6 * 3600, urgency: "high" });
        resultado.enviados++;
        resultado.aceptados[i]++;
      } catch (e) {
        resultado.fallidos++;
        const codigo = (e as { statusCode?: number }).statusCode;
        // 404/410: el celular ya no acepta avisos. 403: la suscripción se hizo con otra llave (se cambió la llave secreta)
        if (sinValidez(codigo)) {
          await borrarSuscripcion(s.endpoint).catch(() => {});
          break;
        }
        console.error("Push:", codigo, (e as Error).message);
      }
    }
  }
  return resultado;
}

// S14-C · Un aviso a UN celular, con resultado claro: "aceptado" (lo recibió el servicio de notificaciones; no garantiza
// que lo viste), "invalido" (ese celular ya no acepta avisos: se quita) o "pendiente" (falló: se reintenta después)
export const idDispositivo = (endpoint: string) => createHash("sha256").update(endpoint).digest("base64url").slice(0, 22);

export async function enviarA(s: SuscripcionPush, aviso: AvisoPush): Promise<"aceptado" | "invalido" | "pendiente"> {
  const llaves = llavesVapid();
  if (!llaves) return "pendiente";
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(aviso), {
      vapidDetails: { subject: `mailto:${process.env.ALLOWED_EMAIL?.trim() || "soluciones.taos@gmail.com"}`, publicKey: llaves.publica, privateKey: llaves.privada },
      TTL: 6 * 3600,
      urgency: "high",
      timeout: 10_000,
    });
    return "aceptado";
  } catch (e) {
    const codigo = (e as { statusCode?: number }).statusCode;
    if (sinValidez(codigo)) {
      await borrarSuscripcion(s.endpoint).catch(() => {});
      return "invalido";
    }
    console.error("Push:", codigo, (e as Error).message);
    return "pendiente";
  }
}

// ---------- Textos de los avisos ----------

const lista = (eventos: Evento[]) =>
  eventos
    .slice(0, 4)
    .map((e) => `${e.todoElDia ? "Todo el día" : horaLocal(e.inicio)} ${e.titulo}`)
    .join(" · ") + (eventos.length > 4 ? ` · y ${eventos.length - 4} más` : "");

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// Mañana: lo de hoy (eventos y tareas que vencen). Noche: lo de mañana, sobre todo lo que empieza temprano.
export function avisoDelDia(momento: "manana" | "noche", hoy: string, eventos: Evento[] | null, tareas: Tarea[] | null): AvisoPush {
  const dia = momento === "manana" ? hoy : sumarDias(hoy, 1);
  const delDia = eventos ? eventosDelDia(eventos, dia).sort((a, b) => (a.todoElDia === b.todoElDia ? Date.parse(a.inicio) - Date.parse(b.inicio) : a.todoElDia ? -1 : 1)) : [];
  const vencen = (tareas ?? []).filter((t) => t.vence && t.vence <= dia);
  const partes: string[] = [];
  if (delDia.length) partes.push(lista(delDia));
  if (vencen.length) partes.push(`${plural(vencen.length, "tarea vence", "tareas vencen")}${momento === "manana" ? " hoy" : " mañana"}: ${vencen.slice(0, 3).map((t) => t.titulo).join(", ")}`);
  if (momento === "manana") {
    return {
      titulo: delDia.length ? `☀️ Hoy tienes ${plural(delDia.length, "evento", "eventos")}` : "☀️ Hoy tienes el día libre",
      cuerpo: partes.join(". ") || (eventos ? "Sin eventos ni tareas para hoy." : "No se pudo leer tu agenda; ábrela para revisar."),
      url: "/",
      etiqueta: "dia",
    };
  }
  const hora = (iso: string) => Number(new Intl.DateTimeFormat("en-US", { timeZone: ZONA, hour: "numeric", hour12: false }).format(new Date(iso))) % 24;
  const temprano = delDia.find((e) => !e.todoElDia && hora(e.inicio) < 10);
  return {
    titulo: temprano ? `🌙 Mañana empiezas temprano: ${horaLocal(temprano.inicio)}` : delDia.length ? `🌙 Mañana: ${plural(delDia.length, "evento", "eventos")}` : "🌙 Mañana no tienes eventos",
    cuerpo: partes.join(". ") || (eventos ? "Descansa. 😴" : "No se pudo leer tu agenda; ábrela para revisar."),
    url: esNube() ? "/" : "/agenda",
    etiqueta: "manana",
  };
}
