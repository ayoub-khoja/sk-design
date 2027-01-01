"use server";

import { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { toObjectId } from "@/lib/db/mongo";
import { requireAdmin } from "@/lib/data/auth";
import { ensureSeeded } from "@/lib/data/content";
import { int, revalidateCatalog, text, withMessage } from "@/lib/data/helpers";

const PAGE = "/admin/avis";

function fields(formData: FormData) {
  const rating = int(formData, "rating");
  return {
    quote: text(formData, "quote", 600),
    name: text(formData, "name", 80),
    role: text(formData, "role", 120),
    rating: Math.min(5, Math.max(1, rating || 5)),
    isVisible: formData.get("is_visible") === "on",
    sortOrder: int(formData, "sort_order"),
  };
}

export async function createReview(formData: FormData) {
  const { db } = await requireAdmin();
  await ensureSeeded(db, "reviews");
  const data = fields(formData);
  if (!data.quote || !data.name) {
    redirect(withMessage(PAGE, "error", "Le texte de l'avis et le nom sont obligatoires."));
  }

  const now = new Date();
  await db.reviews.insertOne({ _id: new ObjectId(), ...data, createdAt: now, updatedAt: now });
  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", `Avis de ${data.name} ajouté.`));
}

export async function updateReview(formData: FormData) {
  const { db } = await requireAdmin();
  const _id = toObjectId(text(formData, "id", 64));
  const data = fields(formData);
  if (!_id) redirect(withMessage(PAGE, "error", "Avis introuvable."));
  if (!data.quote || !data.name) {
    redirect(withMessage(PAGE, "error", "Le texte de l'avis et le nom sont obligatoires."));
  }

  await db.reviews.updateOne({ _id }, { $set: { ...data, updatedAt: new Date() } });
  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", `Avis de ${data.name} enregistré.`));
}

export async function deleteReview(formData: FormData) {
  const { db } = await requireAdmin();
  const _id = toObjectId(text(formData, "id", 64));
  if (!_id) redirect(withMessage(PAGE, "error", "Avis introuvable."));

  await db.reviews.deleteOne({ _id });
  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", "Avis supprimé."));
}
