import { after } from "next/server";
import { isDbConfigured } from "@/lib/db/config";
import { collections } from "@/lib/db/mongo";

/**
 * Adresse permanente des codes QR imprimés : /q/<code>.
 *
 * Le code imprimé ne change jamais ; cette page renvoie vers la destination
 * choisie dans l'admin (modifiable à tout moment). Elle ne tombe jamais en
 * erreur : code inconnu, désactivé ou base injoignable → page d'accueil.
 * Redirection temporaire, jamais mise en cache, pour qu'un changement de
 * destination s'applique tout de suite, même sur un téléphone déjà scanné.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const code = (await params).code.toLowerCase().slice(0, 40);
  let target = "/";

  if (isDbConfigured) {
    try {
      const db = await collections();
      const qr = await db.qrcodes.findOne(
        { code },
        { projection: { _id: 1, target: 1, isActive: 1 } },
      );
      if (qr?.isActive && qr.target) {
        target = qr.target;
        // Compteur de scans, après l'envoi de la réponse (ne ralentit pas).
        after(() =>
          db.qrcodes
            .updateOne({ _id: qr._id }, { $inc: { scans: 1 }, $set: { lastScanAt: new Date() } })
            .catch((err) => console.error("Compteur QR", err)),
        );
      }
    } catch (err) {
      console.error("Code QR : base indisponible", err);
    }
  }

  // Page du site : adresse relative, résolue par le navigateur sur le
  // domaine réellement scanné (jamais « localhost » derrière un proxy).
  let location = "/";
  if (target.startsWith("/") && !target.startsWith("//")) {
    try {
      location = encodeURI(decodeURI(target));
    } catch {
      location = "/";
    }
  } else {
    try {
      location = new URL(target).toString();
    } catch {
      location = "/";
    }
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex",
    },
  });
}
