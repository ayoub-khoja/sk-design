"use server";

import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { deletePhotos, uploadLogo } from "@/lib/db/media";
import { toObjectId } from "@/lib/db/mongo";
import { requireAdmin } from "@/lib/data/auth";
import { ensureSeeded } from "@/lib/data/content";
import { int, revalidateCatalog, text, withMessage } from "@/lib/data/helpers";
import { isHexColor } from "@/lib/qr/render";

const PAGE = "/admin/partenaires";
const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"]);

function logoFile(formData: FormData) {
  const file = formData.get("logo");
  return file instanceof File && file.size > 0 ? file : null;
}

function checkLogo(file: File) {
  if (!TYPES.has(file.type)) return "Format de logo non accepté (PNG, JPG, WebP ou SVG).";
  if (file.size > MAX_SIZE) return "Le logo dépasse 5 Mo.";
  return null;
}

function fields(formData: FormData) {
  const bg = text(formData, "bg", 7);
  return {
    name: text(formData, "name", 120),
    fill: formData.get("fill") === "on",
    bg: formData.get("bg_on") === "on" && isHexColor(bg) ? bg.toLowerCase() : "",
    isVisible: formData.get("is_visible") === "on",
    sortOrder: int(formData, "sort_order"),
  };
}

export async function createPartner(formData: FormData) {
  const { db } = await requireAdmin();
  await ensureSeeded(db, "partners");
  const data = fields(formData);
  const file = logoFile(formData);
  if (!data.name) redirect(withMessage(PAGE, "error", "Le nom est obligatoire."));
  if (!file) redirect(withMessage(PAGE, "error", "Choisissez le logo."));
  const problem = checkLogo(file);
  if (problem) redirect(withMessage(PAGE, "error", problem));

  let failure: string | null = null;
  try {
    const logo = await uploadLogo(file);
    const now = new Date();
    await db.partners.insertOne({
      _id: new ObjectId(),
      ...data,
      logoFileId: logo.id,
      width: logo.width,
      height: logo.height,
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    failure = `Envoi impossible : ${(err as Error).message}`;
  }
  if (failure) redirect(withMessage(PAGE, "error", failure));

  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", `« ${data.name} » ajouté.`));
}

export async function updatePartner(formData: FormData) {
  const { db } = await requireAdmin();
  const _id = toObjectId(text(formData, "id", 64));
  const data = fields(formData);
  if (!_id) redirect(withMessage(PAGE, "error", "Partenaire introuvable."));
  if (!data.name) redirect(withMessage(PAGE, "error", "Le nom est obligatoire."));

  const existing = await db.partners.findOne({ _id });
  if (!existing) redirect(withMessage(PAGE, "error", "Partenaire introuvable."));

  const file = logoFile(formData);
  const problem = file && checkLogo(file);
  if (problem) redirect(withMessage(PAGE, "error", problem));

  let failure: string | null = null;
  try {
    if (file) {
      const logo = await uploadLogo(file);
      await db.partners.updateOne(
        { _id },
        {
          $set: { ...data, logoFileId: logo.id, width: logo.width, height: logo.height, updatedAt: new Date() },
          $unset: { logoPath: "" },
        },
      );
      if (existing.logoFileId) await deletePhotos([existing.logoFileId]);
    } else {
      await db.partners.updateOne({ _id }, { $set: { ...data, updatedAt: new Date() } });
    }
  } catch (err) {
    failure = `Erreur : ${(err as Error).message}`;
  }
  if (failure) redirect(withMessage(PAGE, "error", failure));

  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", `« ${data.name} » enregistré.`));
}

export async function deletePartner(formData: FormData) {
  const { db } = await requireAdmin();
  const _id = toObjectId(text(formData, "id", 64));
  if (!_id) redirect(withMessage(PAGE, "error", "Partenaire introuvable."));

  const doc = await db.partners.findOneAndDelete({ _id });
  if (doc?.logoFileId) await deletePhotos([doc.logoFileId]);

  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", "Partenaire supprimé."));
}
