import type { NextRequest } from "next/server";
import { toObjectId } from "@/lib/db/mongo";
import { requireAdmin } from "@/lib/data/auth";
import { parseQrStyle } from "@/lib/qr/params";
import { DEFAULT_QR_STYLE, qrColorProblem } from "@/lib/qr/render";
import { qrPngFile, qrSvgFile } from "@/lib/qr/server";

/**
 * Téléchargement d'un code QR : /admin/qr-download/<id>?format=png|svg
 * L'apparence peut être passée dans l'URL (aperçu non enregistré) ; le
 * contenu du code, lui, est toujours l'adresse permanente /q/<code>.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { db } = await requireAdmin();
  const _id = toObjectId((await params).id);
  const qr = _id ? await db.qrcodes.findOne({ _id }) : null;
  if (!qr) return new Response("Code QR introuvable", { status: 404 });

  const query = request.nextUrl.searchParams;
  const saved = { ...DEFAULT_QR_STYLE, ...qr.style };
  let style = parseQrStyle((key) => query.get(key) ?? "", saved);
  if (qrColorProblem(style)) style = saved;

  const format = query.get("format") === "svg" ? "svg" : "png";
  const name = `qr-skdesign-${qr.code}.${format}`;
  const headers = {
    "Content-Disposition": `attachment; filename="${name}"`,
    "Cache-Control": "private, no-store",
  };

  if (format === "svg") {
    return new Response(await qrSvgFile(qr.code, style), {
      headers: { ...headers, "Content-Type": "image/svg+xml; charset=utf-8" },
    });
  }
  const png = await qrPngFile(qr.code, style);
  return new Response(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
}
