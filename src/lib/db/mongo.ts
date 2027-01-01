import "server-only";
import { MongoClient, ObjectId, type Db } from "mongodb";
import type { QrStyle } from "@/lib/qr/render";
import { MONGODB_DB, MONGODB_URI } from "./config";

// Un seul client pour toute l'application. En développement, il est gardé
// sur globalThis pour survivre aux rechargements à chaud.
const globalForMongo = globalThis as unknown as {
  _mongoClient?: Promise<MongoClient>;
};

function getClient() {
  if (!MONGODB_URI) throw new Error("MONGODB_URI n'est pas défini.");
  globalForMongo._mongoClient ??= new MongoClient(MONGODB_URI, {
    maxPoolSize: 10,
  })
    .connect()
    .catch((err) => {
      // Permet une nouvelle tentative au prochain appel.
      globalForMongo._mongoClient = undefined;
      throw err;
    });
  return globalForMongo._mongoClient;
}

export async function getDb(): Promise<Db> {
  return (await getClient()).db(MONGODB_DB);
}

/** Convertit une chaîne en ObjectId, ou null si elle n'est pas valide. */
export function toObjectId(id: string): ObjectId | null {
  return ObjectId.isValid(id) && /^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null;
}

// ─── Documents stockés ──────────────────────────────────────────────────

export type AdminDoc = {
  _id: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
};

export type CategoryDoc = {
  _id: ObjectId;
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
  createdAt: Date;
};

export type ImageDoc = {
  fileId: ObjectId;
  alt: string;
  sortOrder: number;
};

export type RealisationDoc = {
  _id: ObjectId;
  categoryId: ObjectId;
  title: string;
  // Anciens champs (plus affichés), conservés pour les données existantes
  kicker?: string;
  description: string;
  tags?: string[];
  note?: string;
  ctaLabel?: string;
  isFeatured: boolean;
  isPublished: boolean;
  sortOrder: number;
  images: ImageDoc[];
  createdAt: Date;
  updatedAt: Date;
};

export const QUOTE_STATUSES = ["nouveau", "en-cours", "traite"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

/** Demande de devis envoyée depuis la page /devis du site. */
export type QuoteDoc = {
  _id: ObjectId;
  name: string;
  phone: string;
  email: string;
  company: string;
  city: string;
  service: string;
  details: string;
  dimensions: string;
  quantity: string;
  deadline: string;
  installation: string;
  status: QuoteStatus;
  createdAt: Date;
};

/** Logo du bandeau « Ils nous font confiance ». */
export type PartnerDoc = {
  _id: ObjectId;
  name: string;
  /** Logo envoyé depuis l'admin (GridFS)… */
  logoFileId?: ObjectId;
  /** …ou logo d'origine du site (/clients/…) */
  logoPath?: string;
  width: number;
  height: number;
  /** Le logo remplit tout le cadre (logos carrés ou photos) */
  fill: boolean;
  /** Couleur de fond du cadre (#rrggbb), vide = blanc */
  bg: string;
  isVisible: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

/** Avis client affiché sur l'accueil. */
export type ReviewDoc = {
  _id: ObjectId;
  quote: string;
  name: string;
  role: string;
  /** Note de 1 à 5 étoiles */
  rating: number;
  isVisible: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

/**
 * Code QR dynamique. Le code imprimé contient toujours la même adresse
 * (/q/<code>) : `code` ne change jamais, seule la destination est modifiable.
 */
export type QrCodeDoc = {
  _id: ObjectId;
  code: string;
  label: string;
  target: string;
  isActive: boolean;
  style: QrStyle;
  scans: number;
  lastScanAt?: Date;
  createdAt: Date;
  updatedAt: Date;
};

/** Réglages uniques (vidéo d'accueil, imports initiaux…), clé = _id. */
export type SettingDoc = {
  _id: string;
  videoFileId?: ObjectId;
  posterFileId?: ObjectId;
  videoName?: string;
  videoSize?: number;
  label?: string;
  done?: boolean;
  updatedAt: Date;
};

export async function collections() {
  const db = await getDb();
  return {
    admins: db.collection<AdminDoc>("admins"),
    categories: db.collection<CategoryDoc>("categories"),
    realisations: db.collection<RealisationDoc>("realisations"),
    quotes: db.collection<QuoteDoc>("quotes"),
    partners: db.collection<PartnerDoc>("partners"),
    reviews: db.collection<ReviewDoc>("reviews"),
    qrcodes: db.collection<QrCodeDoc>("qrcodes"),
    settings: db.collection<SettingDoc>("settings"),
  };
}
