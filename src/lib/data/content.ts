import "server-only";
import { cache } from "react";
import { ObjectId } from "mongodb";
import { CLIENT_LOGOS, TESTIMONIALS } from "@/constants/content";
import { isDbConfigured, publicImageUrl } from "@/lib/db/config";
import { collections, type PartnerDoc, type ReviewDoc } from "@/lib/db/mongo";

// Contenus de l'accueil modifiables dans l'admin : vidéo, partenaires, avis.
// Chacun est indépendant. Tant que l'admin n'a jamais ouvert une section,
// le site affiche le contenu d'origine (constants/content.ts) ; à la
// première ouverture, ce contenu est importé en base pour être modifié.

export type PartnerLogo = {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  fill: boolean;
  bg: string;
};

export type Review = {
  id: string;
  quote: string;
  name: string;
  role: string;
  rating: number;
  initial: string;
};

export type HeroVideoContent = {
  src: string;
  poster: string;
  label: string;
  /** false = vidéo d'origine du site */
  custom: boolean;
};

export const DEFAULT_VIDEO: HeroVideoContent = {
  src: "/videos/skdesign-video.mp4",
  poster: "/videos/skdesign-video-poster.webp",
  label:
    "Vidéo de présentation SK Design : nos réalisations en enseignes, vitrines et impression, et nos coordonnées",
  custom: false,
};

const SORT = { sortOrder: 1, createdAt: 1 } as const;

export const initialOf = (name: string) =>
  (name.replace(/^(M\.|Mme|Mr|Dr)\s+/i, "").trim()[0] ?? "?").toUpperCase();

export function toPartnerLogo(doc: PartnerDoc): PartnerLogo {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    src: doc.logoFileId ? publicImageUrl(doc.logoFileId.toHexString()) : (doc.logoPath ?? ""),
    width: doc.width,
    height: doc.height,
    fill: doc.fill,
    bg: doc.bg,
  };
}

export function toReview(doc: ReviewDoc): Review {
  return {
    id: doc._id.toHexString(),
    quote: doc.quote,
    name: doc.name,
    role: doc.role,
    rating: doc.rating,
    initial: initialOf(doc.name),
  };
}

// ─── Contenu d'origine ──────────────────────────────────────────────────

const staticPartners = (): PartnerLogo[] =>
  CLIENT_LOGOS.map((logo, i) => ({
    id: `static-${i}`,
    name: logo.name,
    src: logo.src,
    width: logo.width,
    height: logo.height,
    fill: "fill" in logo && logo.fill,
    bg: "bg" in logo ? logo.bg : "",
  }));

const staticReviews = (): Review[] =>
  TESTIMONIALS.map((t, i) => ({
    id: `static-${i}`,
    quote: t.quote,
    name: t.name,
    role: t.role,
    rating: 5,
    initial: t.initial,
  }));

type Db = Awaited<ReturnType<typeof collections>>;
type SeedKey = "partners" | "reviews";

/**
 * Importe le contenu d'origine en base, une seule fois (même si deux
 * onglets s'ouvrent en même temps : seul l'inscription du drapeau gagne).
 */
export async function ensureSeeded(db: Db, key: SeedKey) {
  const res = await db.settings.updateOne(
    { _id: `seed:${key}` },
    { $setOnInsert: { done: true, updatedAt: new Date() } },
    { upsert: true },
  );
  if (!res.upsertedCount) return;

  const now = new Date();
  if (key === "partners") {
    await db.partners.insertMany(
      CLIENT_LOGOS.map((logo, i) => ({
        _id: new ObjectId(),
        name: logo.name,
        logoPath: logo.src,
        width: logo.width,
        height: logo.height,
        fill: "fill" in logo && logo.fill,
        bg: "bg" in logo ? logo.bg : "",
        isVisible: true,
        sortOrder: i + 1,
        createdAt: now,
        updatedAt: now,
      })),
    );
  } else {
    await db.reviews.insertMany(
      TESTIMONIALS.map((t, i) => ({
        _id: new ObjectId(),
        quote: t.quote,
        name: t.name,
        role: t.role,
        rating: 5,
        isVisible: true,
        sortOrder: i + 1,
        createdAt: now,
        updatedAt: now,
      })),
    );
  }
}

async function isSeeded(db: Db, key: SeedKey) {
  return Boolean(await db.settings.countDocuments({ _id: `seed:${key}` }));
}

// ─── Lecture pour le site public ────────────────────────────────────────

export const getPartnerLogos = cache(async (): Promise<PartnerLogo[]> => {
  if (!isDbConfigured) return staticPartners();
  try {
    const db = await collections();
    if (!(await isSeeded(db, "partners"))) return staticPartners();
    const docs = await db.partners.find({ isVisible: true }).sort(SORT).toArray();
    return docs.map(toPartnerLogo).filter((p) => p.src);
  } catch (err) {
    console.error("Partenaires MongoDB indisponibles", err);
    return staticPartners();
  }
});

export const getReviews = cache(async (): Promise<Review[]> => {
  if (!isDbConfigured) return staticReviews();
  try {
    const db = await collections();
    if (!(await isSeeded(db, "reviews"))) return staticReviews();
    const docs = await db.reviews.find({ isVisible: true }).sort(SORT).toArray();
    return docs.map(toReview);
  } catch (err) {
    console.error("Avis MongoDB indisponibles", err);
    return staticReviews();
  }
});

export const getHeroVideo = cache(async (): Promise<HeroVideoContent> => {
  if (!isDbConfigured) return DEFAULT_VIDEO;
  try {
    const db = await collections();
    const doc = await db.settings.findOne({ _id: "heroVideo" });
    if (!doc?.videoFileId) return DEFAULT_VIDEO;
    return {
      src: publicImageUrl(doc.videoFileId.toHexString()),
      poster: doc.posterFileId ? publicImageUrl(doc.posterFileId.toHexString()) : "",
      label: doc.label || DEFAULT_VIDEO.label,
      custom: true,
    };
  } catch (err) {
    console.error("Vidéo MongoDB indisponible", err);
    return DEFAULT_VIDEO;
  }
});
