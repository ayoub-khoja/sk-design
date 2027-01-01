import {
  QR_CORNER_STYLES,
  QR_DOT_STYLES,
  isHexColor,
  type QrStyle,
} from "./render";

/**
 * Lit une apparence de QR (formulaire ou paramètres d'URL) ; chaque valeur
 * invalide ou absente reprend celle de `fallback`.
 */
export function parseQrStyle(get: (key: string) => string, fallback: QrStyle): QrStyle {
  const color = (key: "fg" | "bg" | "corner") => {
    const v = get(key).trim();
    return isHexColor(v) ? v.toLowerCase() : fallback[key];
  };
  const dots = get("dots") as QrStyle["dots"];
  const corners = get("corners") as QrStyle["corners"];
  const logo = get("logo");

  return {
    fg: color("fg"),
    bg: color("bg"),
    corner: color("corner"),
    dots: QR_DOT_STYLES.includes(dots) ? dots : fallback.dots,
    corners: QR_CORNER_STYLES.includes(corners) ? corners : fallback.corners,
    logo: logo === "" ? fallback.logo : logo === "1" || logo === "on",
  };
}

/** Paramètres d'URL de l'apparence (lien de téléchargement). */
export function qrStyleQuery(style: QrStyle) {
  return new URLSearchParams({
    fg: style.fg,
    bg: style.bg,
    corner: style.corner,
    dots: style.dots,
    corners: style.corners,
    logo: style.logo ? "1" : "0",
  }).toString();
}
