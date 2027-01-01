"use server";

import type { ObjectId } from "mongodb";
import { redirect } from "next/navigation";
import { deletePhotos, uploadPoster, uploadVideo } from "@/lib/db/media";
import { requireAdmin } from "@/lib/data/auth";
import { revalidateCatalog, text, withMessage } from "@/lib/data/helpers";

const PAGE = "/admin/video";
export type VideoState = { error?: string };

const MAX_VIDEO = 50 * 1024 * 1024; // 50 Mo
const VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

function file(formData: FormData, key: string) {
  const f = formData.get(key);
  return f instanceof File && f.size > 0 ? f : null;
}

export async function saveVideo(_prev: VideoState, formData: FormData): Promise<VideoState> {
  const { db } = await requireAdmin();
  const current = await db.settings.findOne({ _id: "heroVideo" });

  const video = file(formData, "video");
  const poster = file(formData, "poster");
  const label = text(formData, "label", 300);

  if (!video && !current?.videoFileId) return { error: "Choisissez une vidéo." };
  if (video) {
    if (!VIDEO_TYPES.has(video.type)) return { error: "Format non accepté : envoyez une vidéo MP4 ou WebM." };
    if (video.size > MAX_VIDEO) return { error: "La vidéo dépasse 50 Mo : compressez-la avant l'envoi." };
  }
  if (poster && !IMAGE_TYPES.has(poster.type)) {
    return { error: "Image d'affiche : JPG, PNG ou WebP uniquement." };
  }

  const uploaded: ObjectId[] = [];
  try {
    const set: Record<string, unknown> = { label, updatedAt: new Date() };
    const unset: Record<string, ""> = {};
    const obsolete: ObjectId[] = [];

    if (video) {
      const id = await uploadVideo(video);
      uploaded.push(id);
      Object.assign(set, { videoFileId: id, videoName: video.name, videoSize: video.size });
      if (current?.videoFileId) obsolete.push(current.videoFileId);
    }
    if (poster) {
      const id = await uploadPoster(poster);
      uploaded.push(id);
      set.posterFileId = id;
      if (current?.posterFileId) obsolete.push(current.posterFileId);
    } else if (video && current?.posterFileId) {
      // Nouvelle vidéo sans affiche : l'ancienne affiche ne correspond plus.
      unset.posterFileId = "";
      obsolete.push(current.posterFileId);
    }

    await db.settings.updateOne(
      { _id: "heroVideo" },
      { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      { upsert: true },
    );
    await deletePhotos(obsolete);
  } catch (err) {
    await deletePhotos(uploaded);
    return { error: `Envoi impossible : ${(err as Error).message}` };
  }

  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", "Vidéo d'accueil enregistrée : elle est en ligne."));
}

/** Remet la vidéo d'origine du site et supprime la vidéo envoyée. */
export async function resetVideo() {
  const { db } = await requireAdmin();
  const doc = await db.settings.findOneAndDelete({ _id: "heroVideo" });
  const ids = [doc?.videoFileId, doc?.posterFileId].filter((id): id is ObjectId => Boolean(id));
  await deletePhotos(ids);

  revalidateCatalog();
  redirect(withMessage(PAGE, "ok", "Vidéo d'origine remise en place."));
}
