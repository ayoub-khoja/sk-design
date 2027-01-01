import "server-only";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { GridFSBucket, type ObjectId } from "mongodb";
import sharp from "sharp";
import { PHOTO_BUCKET } from "./config";
import { getDb } from "./mongo";

async function bucket() {
  return new GridFSBucket(await getDb(), { bucketName: PHOTO_BUCKET });
}

/** Taille maximale (en pixels) du plus grand côté d'une photo stockée. */
const MAX_DIMENSION = 1920;
const WEBP_QUALITY = 80;

/**
 * Compresse une photo avant stockage : redressée selon l'orientation de
 * l'appareil, réduite à 1920 px max, convertie en WebP et débarrassée des
 * métadonnées (dont la position GPS). Une photo de téléphone de 3 à 8 Mo
 * passe en général sous 400 Ko, sans perte visible.
 */
export async function optimizeImage(input: Buffer) {
  return sharp(input)
    .rotate()
    .resize({
      width: MAX_DIMENSION,
      height: MAX_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();
}

/** Enregistre des octets dans GridFS ; renvoie l'identifiant du fichier. */
async function storeBuffer(
  name: string,
  data: Buffer,
  metadata: Record<string, unknown>,
): Promise<ObjectId> {
  const b = await bucket();
  return new Promise((resolve, reject) => {
    const upload = b.openUploadStream(name, { metadata });
    upload.once("error", reject);
    upload.once("finish", () => resolve(upload.id as ObjectId));
    upload.end(data);
  });
}

const webpName = (file: File) => file.name.replace(/\.[^.]+$/, "") + ".webp";

/** Compresse puis enregistre une photo dans GridFS ; renvoie son identifiant. */
export async function uploadPhoto(file: File): Promise<ObjectId> {
  const data = await optimizeImage(Buffer.from(await file.arrayBuffer()));
  return storeBuffer(webpName(file), data, {
    contentType: "image/webp",
    originalSize: file.size,
  });
}

/**
 * Logo de partenaire : réduit à 480 px de large max (affiché en 160 px),
 * transparence conservée. Renvoie aussi ses dimensions.
 */
export async function uploadLogo(file: File) {
  // Logo vectoriel (SVG) : rendu en haute densité pour rester net.
  const density = file.type === "image/svg+xml" ? 300 : undefined;
  const { data, info } = await sharp(Buffer.from(await file.arrayBuffer()), { density })
    .rotate()
    .resize({ width: 480, height: 480, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90, alphaQuality: 100 })
    .toBuffer({ resolveWithObject: true });
  const id = await storeBuffer(webpName(file), data, {
    contentType: "image/webp",
    originalSize: file.size,
  });
  return { id, width: info.width, height: info.height };
}

/** Image d'affiche d'une vidéo (1080 px max). */
export async function uploadPoster(file: File) {
  const data = await sharp(Buffer.from(await file.arrayBuffer()))
    .rotate()
    .resize({ width: 1080, height: 1350, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  return storeBuffer(webpName(file), data, { contentType: "image/webp" });
}

/** Vidéo envoyée telle quelle (pas de recompression), en flux. */
export async function uploadVideo(file: File): Promise<ObjectId> {
  const b = await bucket();
  const upload = b.openUploadStream(file.name, {
    metadata: { contentType: file.type || "video/mp4", originalSize: file.size },
  });
  await pipeline(Readable.fromWeb(file.stream() as import("node:stream/web").ReadableStream), upload);
  return upload.id as ObjectId;
}

/** Supprime des photos (les identifiants inconnus sont ignorés). */
export async function deletePhotos(ids: ObjectId[]) {
  if (ids.length === 0) return;
  const b = await bucket();
  for (const id of ids) {
    try {
      await b.delete(id);
    } catch {
      // Déjà supprimée : rien à faire.
    }
  }
}

/**
 * Ouvre un fichier (photo ou vidéo) en lecture, ou null s'il n'existe pas.
 * `range` : octets demandés [début, fin] inclus (lecture vidéo).
 */
export async function openPhoto(
  id: ObjectId,
  range?: { start: number; end?: number } | { suffix: number },
) {
  const b = await bucket();
  const [file] = await b.find({ _id: id }).limit(1).toArray();
  if (!file) return null;

  const contentType =
    (file.metadata?.contentType as string | undefined) ?? "application/octet-stream";
  const total = file.length;

  if (range) {
    // « bytes=-500 » : les 500 derniers octets.
    const start = "suffix" in range ? Math.max(0, total - range.suffix) : range.start;
    const end = "suffix" in range ? total - 1 : Math.min(range.end ?? total - 1, total - 1);
    if (start >= total || start > end) return { contentType, total, invalidRange: true as const };
    return {
      contentType,
      total,
      start,
      end,
      length: end - start + 1,
      // Pour GridFS, `end` est exclusif.
      stream: b.openDownloadStream(id, { start, end: end + 1 }),
    };
  }

  return { contentType, total, length: total, stream: b.openDownloadStream(id) };
}
