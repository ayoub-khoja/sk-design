import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import QRCode from "qrcode";
import sharp from "sharp";
import { SITE } from "@/constants/site";
import { renderQrSvg, type QrMatrix, type QrStyle } from "./render";

/**
 * Domaine inscrit dans les codes QR imprimés. Fixé sur le domaine officiel
 * (et non sur NEXT_PUBLIC_SITE_URL, qui vaut localhost en développement)
 * pour qu'un code téléchargé depuis n'importe quel poste reste valable.
 * QR_BASE_URL permet de tester avec un téléphone sur le réseau local.
 */
export const QR_PRODUCTION_URL = "https://www.skdesign.tn";
export const QR_BASE_URL = (process.env.QR_BASE_URL || QR_PRODUCTION_URL).replace(/\/+$/, "");
export const isQrTestDomain = QR_BASE_URL !== QR_PRODUCTION_URL;

/** Adresse permanente contenue dans le code QR. */
export function qrPublicUrl(code: string) {
  return `${QR_BASE_URL}/q/${code}`;
}

/** Grille du code QR (correction d'erreurs maximale : supporte le logo). */
export function qrMatrix(text: string): QrMatrix {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: "H" });
  const rows: string[] = [];
  for (let r = 0; r < modules.size; r++) {
    let row = "";
    for (let c = 0; c < modules.size; c++) row += modules.get(r, c) ? "1" : "0";
    rows.push(row);
  }
  return rows;
}

let logoDataUri: Promise<string> | undefined;
/** Logo SK Design intégré au fichier (pour qu'il soit autonome). */
function logoData() {
  logoDataUri ??= readFile(path.join(process.cwd(), "public", SITE.logo.replace(/^\//, "")))
    .then((buf) => sharp(buf).resize(256, 256, { fit: "inside" }).png().toBuffer())
    .then((png) => `data:image/png;base64,${png.toString("base64")}`)
    .catch((err) => {
      logoDataUri = undefined;
      throw err;
    });
  return logoDataUri;
}

/** Fichier SVG autonome (logo inclus). */
export async function qrSvgFile(code: string, style: QrStyle, pixels = 1024) {
  const logoHref = style.logo ? await logoData() : undefined;
  return renderQrSvg(qrMatrix(qrPublicUrl(code)), style, { logoHref, size: pixels });
}

/** Image PNG haute définition (impression). */
export async function qrPngFile(code: string, style: QrStyle, pixels = 2048) {
  const svg = await qrSvgFile(code, style, pixels);
  return sharp(Buffer.from(svg), { density: 300 }).resize(pixels, pixels).png().toBuffer();
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
/** Code court aléatoire (sans caractères ambigus : l, 1, o, 0, i). */
export function randomQrCode(length = 6) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Code choisi par l'admin : minuscules, chiffres et tirets. */
export function normalizeQrCode(value: string) {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * Destination valable : page du site (/…), lien web (https://…),
 * téléphone (tel:), e-mail (mailto:) ou WhatsApp (https://wa.me/…).
 * Renvoie la destination nettoyée, ou null.
 */
export function normalizeTarget(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  if (v.startsWith("/") && !v.startsWith("//")) return v.slice(0, 500);
  if (/^(tel|mailto):/i.test(v)) return v.slice(0, 500);
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString().slice(0, 1000);
  } catch {
    return null;
  }
}
