// Dessin d'un code QR personnalisé en SVG, à partir de sa grille de modules.
// Sans dépendance : utilisé côté serveur (téléchargement) et dans le
// navigateur (aperçu en direct dans l'admin).

export const QR_DOT_STYLES = ["square", "rounded", "dots"] as const;
export const QR_CORNER_STYLES = ["square", "rounded", "circle"] as const;

export type QrStyle = {
  /** Couleur des points */
  fg: string;
  /** Couleur du fond */
  bg: string;
  /** Couleur des 3 carrés de repérage (coins) */
  corner: string;
  dots: (typeof QR_DOT_STYLES)[number];
  corners: (typeof QR_CORNER_STYLES)[number];
  /** Logo SK Design au centre */
  logo: boolean;
};

export const DEFAULT_QR_STYLE: QrStyle = {
  fg: "#09090b",
  bg: "#ffffff",
  corner: "#d4202c",
  dots: "rounded",
  corners: "rounded",
  logo: true,
};

export const DOT_LABELS: Record<QrStyle["dots"], string> = {
  square: "Carrés",
  rounded: "Arrondis",
  dots: "Ronds",
};
export const CORNER_LABELS: Record<QrStyle["corners"], string> = {
  square: "Carrés",
  rounded: "Arrondis",
  circle: "Cercles",
};

/** Grille du QR : une chaîne de « 0 » / « 1 » par ligne. */
export type QrMatrix = string[];

/** Marge blanche autour du code (4 modules : norme QR). */
const QUIET = 4;

const HEX = /^#[0-9a-f]{6}$/i;
export const isHexColor = (v: string) => HEX.test(v);

/** Luminance relative WCAG d'une couleur #rrggbb. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Problème de lisibilité des couleurs, ou null si tout va bien.
 * Les lecteurs de QR ont besoin de points foncés sur fond clair, bien
 * contrastés.
 */
export function qrColorProblem(style: Pick<QrStyle, "fg" | "bg" | "corner">) {
  for (const [name, color] of [
    ["points", style.fg],
    ["coins", style.corner],
  ] as const) {
    const fg = luminance(color);
    const bg = luminance(style.bg);
    if (fg >= bg) return `La couleur des ${name} doit être plus foncée que le fond.`;
    if ((bg + 0.05) / (fg + 0.05) < 3) {
      return `Contraste trop faible entre les ${name} et le fond : le code risque de ne pas être lu.`;
    }
  }
  return null;
}

/** Nombre de modules (impair) réservés au logo au centre. */
function logoModules(size: number) {
  const n = Math.floor(size * 0.24);
  return n % 2 === 0 ? n - 1 : n;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

/** Carré de repérage (7×7) à la position x, y. */
function finder(x: number, y: number, style: QrStyle) {
  const { corner, bg, corners } = style;
  if (corners === "circle") {
    return (
      `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="3" fill="none" stroke="${corner}" stroke-width="1"/>` +
      `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="1.5" fill="${corner}"/>`
    );
  }
  const [r1, r2, r3] = corners === "rounded" ? [2, 1.2, 0.9] : [0, 0, 0];
  return (
    `<rect x="${x}" y="${y}" width="7" height="7" rx="${r1}" fill="${corner}"/>` +
    `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${r2}" fill="${bg}"/>` +
    `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${r3}" fill="${corner}"/>`
  );
}

/**
 * Centres des motifs d'alignement (norme QR, version 2 et plus) : petits
 * carrés 5×5 que les lecteurs cherchent pour corriger la perspective.
 */
function alignmentCenters(size: number): [number, number][] {
  const version = (size - 17) / 4;
  if (version < 2) return [];
  const count = Math.floor(version / 7) + 2;
  const step = version === 32 ? 26 : Math.ceil((size - 13) / (2 * count - 2)) * 2;
  const coords = [6];
  for (let i = count - 1; i > 0; i--) coords.splice(1, 0, size - 7 - (count - 1 - i) * step);
  const centers: [number, number][] = [];
  for (const r of coords) {
    for (const c of coords) {
      const overlapsFinder =
        (r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6);
      if (!overlapsFinder) centers.push([r, c]);
    }
  }
  return centers;
}

/** Motif d'alignement plein (lisible quelle que soit la forme des points). */
function alignment(r: number, c: number, style: QrStyle) {
  const x = c - 2 + QUIET;
  const y = r - 2 + QUIET;
  const [r1, r2, r3] = style.corners === "square" ? [0, 0, 0] : [1.4, 0.8, 0.5];
  return (
    `<rect x="${x}" y="${y}" width="5" height="5" rx="${r1}" fill="${style.fg}"/>` +
    `<rect x="${x + 1}" y="${y + 1}" width="3" height="3" rx="${r2}" fill="${style.bg}"/>` +
    `<rect x="${x + 2}" y="${y + 2}" width="1" height="1" rx="${r3}" fill="${style.fg}"/>`
  );
}

/**
 * SVG complet du code QR.
 * @param logoHref adresse (ou data: URI) du logo placé au centre
 */
export function renderQrSvg(
  matrix: QrMatrix,
  style: QrStyle,
  { logoHref, size: pixels }: { logoHref?: string; size?: number } = {},
) {
  const size = matrix.length;
  const total = size + QUIET * 2;
  const withLogo = style.logo && Boolean(logoHref);

  // Zone du logo (carré centré), libérée des modules.
  const lm = withLogo ? logoModules(size) : 0;
  const l0 = (size - lm) / 2;
  const inLogo = (r: number, c: number) =>
    withLogo && r >= l0 - 1 && r < l0 + lm + 1 && c >= l0 - 1 && c < l0 + lm + 1;

  const inFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  // Motifs d'alignement dessinés d'un bloc (hors zone du logo).
  const aligns = alignmentCenters(size).filter(([r, c]) => !inLogo(r, c));
  const inAlign = (r: number, c: number) =>
    aligns.some(([ar, ac]) => Math.abs(r - ar) <= 2 && Math.abs(c - ac) <= 2);

  let path = "";
  let circles = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c] !== "1" || inFinder(r, c) || inLogo(r, c) || inAlign(r, c)) continue;
      const x = c + QUIET;
      const y = r + QUIET;
      if (style.dots === "dots") {
        circles += `<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.46"/>`;
      } else if (style.dots === "rounded") {
        // Carré aux coins arrondis (rayon 0,3 module)
        const k = 0.3;
        const s = 0.4; // côté droit = 1 - 2k
        path +=
          `M${round(x + k)} ${y}h${s}a${k} ${k} 0 0 1 ${k} ${k}v${s}` +
          `a${k} ${k} 0 0 1 -${k} ${k}h-${s}a${k} ${k} 0 0 1 -${k} -${k}` +
          `v-${s}a${k} ${k} 0 0 1 ${k} -${k}z`;
      } else {
        path += `M${x} ${y}h1v1h-1z`;
      }
    }
  }

  const far = size - 7 + QUIET;
  let logo = "";
  if (withLogo) {
    const pad = 0.6;
    const lx = l0 + QUIET;
    logo =
      `<rect x="${round(lx - pad)}" y="${round(lx - pad)}" width="${round(lm + pad * 2)}" height="${round(lm + pad * 2)}" rx="${round(lm * 0.22)}" fill="${style.bg}"/>` +
      `<image href="${escapeAttr(logoHref!)}" x="${lx}" y="${lx}" width="${lm}" height="${lm}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  const dim = pixels ? ` width="${pixels}" height="${pixels}"` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}"${dim} role="img" aria-label="Code QR">` +
    `<rect width="${total}" height="${total}" fill="${style.bg}"/>` +
    `<g fill="${style.fg}">${path ? `<path d="${path}"/>` : ""}${circles}</g>` +
    aligns.map(([r, c]) => alignment(r, c, style)).join("") +
    finder(QUIET, QUIET, style) +
    finder(far, QUIET, style) +
    finder(QUIET, far, style) +
    logo +
    `</svg>`
  );
}

function escapeAttr(value: string) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
