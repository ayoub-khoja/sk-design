import { Readable } from "node:stream";
import { isDbConfigured } from "@/lib/db/config";
import { openPhoto } from "@/lib/db/media";
import { toObjectId } from "@/lib/db/mongo";

const HEADERS = {
  // Un fichier ne change jamais pour un même identifiant.
  "Cache-Control": "public, max-age=31536000, immutable",
  "X-Content-Type-Options": "nosniff",
  "Accept-Ranges": "bytes",
};

/** « bytes=début-fin » → octets demandés, ou null si absent / non géré. */
function parseRange(header: string | null) {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  if (!m[1]) return { suffix: Number(m[2]) };
  return { start: Number(m[1]), end: m[2] ? Number(m[2]) : undefined };
}

/**
 * Sert une photo ou une vidéo stockée dans MongoDB (GridFS) : /media/<id>.
 * Gère les requêtes partielles (Range), indispensables à la lecture des
 * vidéos sur iPhone / Safari et à l'avance rapide.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const fileId = toObjectId(id);
  if (!isDbConfigured || !fileId) return new Response("Not found", { status: 404 });

  const range = parseRange(request.headers.get("range")) ?? undefined;
  const file = await openPhoto(fileId, range);
  if (!file) return new Response("Not found", { status: 404 });

  if ("invalidRange" in file) {
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": `bytes */${file.total}` },
    });
  }

  const body = Readable.toWeb(file.stream) as ReadableStream;
  const headers = {
    ...HEADERS,
    "Content-Type": file.contentType,
    "Content-Length": String(file.length),
  };

  if (range && "start" in file) {
    return new Response(body, {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${file.start}-${file.end}/${file.total}` },
    });
  }
  return new Response(body, { headers });
}
