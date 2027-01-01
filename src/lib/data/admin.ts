import "server-only";
import { ObjectId } from "mongodb";
import { publicImageUrl } from "@/lib/db/config";
import { toObjectId, type QuoteStatus } from "@/lib/db/mongo";
import { DEFAULT_QR_STYLE, type QrStyle } from "@/lib/qr/render";
import {
  DEFAULT_VIDEO,
  ensureSeeded,
  toPartnerLogo,
  toReview,
  type PartnerLogo,
  type Review,
} from "./content";
import { requireAdmin } from "./auth";
import {
  CATEGORY_SORT,
  REALISATION_SORT,
  toCategory,
  toRealisation,
} from "./mappers";

export async function listCategories() {
  const { db } = await requireAdmin();
  const [cats, counts] = await Promise.all([
    db.categories.find().sort(CATEGORY_SORT).toArray(),
    db.realisations
      .aggregate<{ _id: unknown; count: number }>([
        { $group: { _id: "$categoryId", count: { $sum: 1 } } },
      ])
      .toArray(),
  ]);
  const countOf = new Map(counts.map((c) => [String(c._id), c.count]));

  return cats.map((c) => ({
    ...toCategory(c),
    count: countOf.get(c._id.toHexString()) ?? 0,
  }));
}

export async function listRealisations(categoryId?: string) {
  const { db } = await requireAdmin();
  const catId = categoryId ? toObjectId(categoryId) : null;
  const filter = catId ? { categoryId: catId } : {};

  const docs = await db.realisations.find(filter).sort(REALISATION_SORT).toArray();
  return docs.map(toRealisation);
}

export async function getRealisation(id: string) {
  const { db } = await requireAdmin();
  const _id = toObjectId(id);
  if (!_id) return null;
  const doc = await db.realisations.findOne({ _id });
  return doc ? toRealisation(doc) : null;
}

export async function getDashboardStats() {
  const { db } = await requireAdmin();
  const [total, published, categories, latest] = await Promise.all([
    db.realisations.countDocuments(),
    db.realisations.countDocuments({ isPublished: true }),
    db.categories.countDocuments(),
    db.realisations.find().sort({ updatedAt: -1 }).limit(5).toArray(),
  ]);

  return { total, published, categories, latest: latest.map(toRealisation) };
}

// ─── Demandes de devis ──────────────────────────────────────────────────

export type AdminQuote = {
  id: string;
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
  createdAt: string;
};

export async function listQuotes(status?: QuoteStatus) {
  const { db } = await requireAdmin();
  const docs = await db.quotes
    .find(status ? { status } : {})
    .sort({ createdAt: -1 })
    .limit(300)
    .toArray();
  return docs.map(
    ({ _id, createdAt, ...rest }): AdminQuote => ({
      ...rest,
      id: _id.toHexString(),
      createdAt: createdAt.toISOString(),
    }),
  );
}

/** Nombre de demandes non traitées (badge du menu admin). */
export async function countNewQuotes() {
  const { db } = await requireAdmin();
  return db.quotes.countDocuments({ status: "nouveau" });
}

// ─── Contenus de l'accueil : partenaires, avis, vidéo ────────────────────

export type AdminPartner = PartnerLogo & { isVisible: boolean; sortOrder: number };
export type AdminReview = Review & { isVisible: boolean; sortOrder: number };

const CONTENT_SORT = { sortOrder: 1, createdAt: 1 } as const;

export async function listPartners(): Promise<AdminPartner[]> {
  const { db } = await requireAdmin();
  await ensureSeeded(db, "partners");
  const docs = await db.partners.find().sort(CONTENT_SORT).toArray();
  return docs.map((d) => ({ ...toPartnerLogo(d), isVisible: d.isVisible, sortOrder: d.sortOrder }));
}

export async function listReviews(): Promise<AdminReview[]> {
  const { db } = await requireAdmin();
  await ensureSeeded(db, "reviews");
  const docs = await db.reviews.find().sort(CONTENT_SORT).toArray();
  return docs.map((d) => ({ ...toReview(d), isVisible: d.isVisible, sortOrder: d.sortOrder }));
}

export async function getVideoSetting() {
  const { db } = await requireAdmin();
  const doc = await db.settings.findOne({ _id: "heroVideo" });
  if (!doc?.videoFileId) return { ...DEFAULT_VIDEO, name: "", size: 0, updatedAt: "" };
  return {
    src: publicImageUrl(doc.videoFileId.toHexString()),
    poster: doc.posterFileId ? publicImageUrl(doc.posterFileId.toHexString()) : "",
    label: doc.label || DEFAULT_VIDEO.label,
    custom: true,
    name: doc.videoName ?? "",
    size: doc.videoSize ?? 0,
    updatedAt: doc.updatedAt.toISOString(),
  };
}

// ─── Codes QR ───────────────────────────────────────────────────────────

export type AdminQr = {
  id: string;
  code: string;
  label: string;
  target: string;
  isActive: boolean;
  style: QrStyle;
  scans: number;
  lastScanAt: string;
  createdAt: string;
};

/** Liste des codes QR ; le 1er (vers l'accueil) est créé automatiquement. */
export async function listQrCodes(): Promise<AdminQr[]> {
  const { db } = await requireAdmin();
  await db.qrcodes.createIndex({ code: 1 }, { unique: true });
  const first = await db.settings.updateOne(
    { _id: "seed:qrcodes" },
    { $setOnInsert: { done: true, updatedAt: new Date() } },
    { upsert: true },
  );
  if (first.upsertedCount && !(await db.qrcodes.countDocuments())) {
    const now = new Date();
    await db.qrcodes.insertOne({
      _id: new ObjectId(),
      code: "site",
      label: "Site web SK Design",
      target: "/",
      isActive: true,
      style: DEFAULT_QR_STYLE,
      scans: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  const docs = await db.qrcodes.find().sort({ createdAt: 1 }).toArray();
  return docs.map((d) => ({
    id: d._id.toHexString(),
    code: d.code,
    label: d.label,
    target: d.target,
    isActive: d.isActive,
    style: { ...DEFAULT_QR_STYLE, ...d.style },
    scans: d.scans,
    lastScanAt: d.lastScanAt?.toISOString() ?? "",
    createdAt: d.createdAt.toISOString(),
  }));
}
