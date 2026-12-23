/** Accesso con cookie firmato. Usa solo Web Crypto, perché gira anche nel middleware. */

export const COOKIE = "rete_sessione";
export const DURATA_SECONDI = 90 * 24 * 60 * 60;

function credenziali(): { utente: string; password: string } | null {
  const utente = process.env.BASIC_AUTH_USER?.trim();
  const password = process.env.BASIC_AUTH_PASSWORD?.trim();
  return utente && password ? { utente, password } : null;
}

export const accessoConfigurato = () => credenziali() !== null;

const esadecimale = (b: ArrayBuffer) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");

/** La chiave dipende dalle credenziali: cambiando la password scadono tutte le sessioni. */
async function firma(testo: string): Promise<string> {
  const c = credenziali();
  if (!c) throw new Error("Credenziali non configurate");
  const chiave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(JSON.stringify([c.utente, c.password])),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return esadecimale(await crypto.subtle.sign("HMAC", chiave, new TextEncoder().encode(testo)));
}

function uguali(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diversi = 0;
  for (let i = 0; i < a.length; i++) diversi |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diversi === 0;
}

/** Maiuscole nel nome utente e spazi ai bordi li aggiungono spesso le tastiere dei telefoni. */
export async function credenzialiValide(utente: string, password: string): Promise<boolean> {
  const c = credenziali();
  if (!c) return false;
  const norma = (u: string, p: string) => firma(JSON.stringify([u.trim().toLowerCase(), p.trim()]));
  return uguali(await norma(utente, password), await norma(c.utente, c.password));
}

export async function creaSessione(): Promise<string> {
  const scadenza = String(Math.floor(Date.now() / 1000) + DURATA_SECONDI);
  return `${scadenza}.${await firma(scadenza)}`;
}

export async function sessioneValida(cookie: string | undefined): Promise<boolean> {
  const [scadenza, firmata] = (cookie ?? "").split(".");
  if (!firmata || !/^\d+$/.test(scadenza) || Number(scadenza) < Date.now() / 1000) return false;
  return uguali(firmata, await firma(scadenza));
}
