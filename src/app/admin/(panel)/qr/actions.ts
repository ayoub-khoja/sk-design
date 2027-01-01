"use server";

import { MongoServerError, ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { toObjectId } from "@/lib/db/mongo";
import { requireAdmin } from "@/lib/data/auth";
import { text, withMessage } from "@/lib/data/helpers";
import { parseQrStyle } from "@/lib/qr/params";
import { DEFAULT_QR_STYLE, qrColorProblem } from "@/lib/qr/render";
import { normalizeQrCode, normalizeTarget, randomQrCode } from "@/lib/qr/server";

const PAGE = "/admin/qr";
const TARGET_ERROR =
  "Destination invalide : une page du site (/realisations), un lien (https://…), tel: ou mailto:.";

/** Codes réservés (trop génériques ou prêtant à confusion). */
const RESERVED = new Set(["admin", "api", "media", "q", "new"]);

export async function createQr(formData: FormData) {
  const { db } = await requireAdmin();
  const label = text(formData, "label", 120);
  const target = normalizeTarget(text(formData, "target", 1000));
  const wanted = normalizeQrCode(text(formData, "code", 60));

  if (!label) redirect(withMessage(PAGE, "error", "Donnez un nom au code QR."));
  if (!target) redirect(withMessage(PAGE, "error", TARGET_ERROR));
  if (wanted && (wanted.length < 3 || RESERVED.has(wanted))) {
    redirect(withMessage(PAGE, "error", "Code personnalisé : 3 caractères minimum, et pas un mot réservé."));
  }

  await db.qrcodes.createIndex({ code: 1 }, { unique: true });
  const now = new Date();
  let code = wanted || randomQrCode();
  let failure: string | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await db.qrcodes.insertOne({
        _id: new ObjectId(),
        code,
        label,
        target,
        isActive: true,
        style: DEFAULT_QR_STYLE,
        scans: 0,
        createdAt: now,
        updatedAt: now,
      });
      failure = null;
      break;
    } catch (err) {
      if (err instanceof MongoServerError && err.code === 11000) {
        if (wanted) {
          failure = `Le code « ${wanted} » existe déjà : choisissez-en un autre.`;
          break;
        }
        code = randomQrCode();
        failure = "Impossible de générer un code unique, réessayez.";
        continue;
      }
      failure = `Erreur : ${(err as Error).message}`;
      break;
    }
  }
  if (failure) redirect(withMessage(PAGE, "error", failure));

  redirect(`${withMessage(PAGE, "ok", `Code QR « ${label} » créé.`)}#qr-${code}`);
}

/**
 * Modifie le nom, la destination, l'état et l'apparence.
 * Le `code` (donc le contenu du QR imprimé) n'est jamais modifié.
 */
export async function updateQr(formData: FormData) {
  const { db } = await requireAdmin();
  const _id = toObjectId(text(formData, "id", 64));
  if (!_id) redirect(withMessage(PAGE, "error", "Code QR introuvable."));

  const label = text(formData, "label", 120);
  const target = normalizeTarget(text(formData, "target", 1000));
  const style = parseQrStyle((key) => String(formData.get(key) ?? ""), DEFAULT_QR_STYLE);
  style.logo = formData.get("logo") === "on";

  if (!label) redirect(withMessage(PAGE, "error", "Donnez un nom au code QR."));
  if (!target) redirect(withMessage(PAGE, "error", TARGET_ERROR));
  const problem = qrColorProblem(style);
  if (problem) redirect(withMessage(PAGE, "error", problem));

  const doc = await db.qrcodes.findOneAndUpdate(
    { _id },
    {
      $set: {
        label,
        target,
        style,
        isActive: formData.get("is_active") === "on",
        updatedAt: new Date(),
      },
    },
  );
  if (!doc) redirect(withMessage(PAGE, "error", "Code QR introuvable."));

  redirect(
    `${withMessage(PAGE, "ok", `« ${label} » enregistré : la nouvelle destination est active.`)}#qr-${doc.code}`,
  );
}

/** Suppression possible seulement si le code n'a jamais été scanné. */
export async function deleteQr(formData: FormData) {
  const { db } = await requireAdmin();
  const _id = toObjectId(text(formData, "id", 64));
  if (!_id) redirect(withMessage(PAGE, "error", "Code QR introuvable."));

  const res = await db.qrcodes.deleteOne({ _id, scans: 0 });
  if (!res.deletedCount) {
    redirect(
      withMessage(
        PAGE,
        "error",
        "Ce code a déjà été scanné : il est peut-être imprimé. Désactivez-le plutôt (il renverra vers l'accueil).",
      ),
    );
  }
  redirect(withMessage(PAGE, "ok", "Code QR supprimé."));
}
