import { headers } from "next/headers";
import { Plus, QrCode, ShieldCheck, TriangleAlert } from "lucide-react";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { QrEditor, type QrPreset } from "@/components/admin/QrEditor";
import { Notice, SubmitButton } from "@/components/admin/ui";
import { SITE, SOCIAL_LINKS, WHATSAPP_MESSAGE } from "@/constants/site";
import { listQrCodes } from "@/lib/data/admin";
import {
  QR_PRODUCTION_URL,
  isQrTestDomain,
  qrMatrix,
  qrPublicUrl,
} from "@/lib/qr/server";
import { cn, whatsappUrl } from "@/lib/utils";
import { createQr, deleteQr } from "./actions";

const PRESETS: QrPreset[] = [
  { label: "Accueil", value: "/" },
  { label: "Réalisations", value: "/realisations" },
  { label: "Demande de devis", value: "/devis" },
  { label: "Contact", value: "/contact" },
  { label: "WhatsApp", value: whatsappUrl(SITE.phones[0], WHATSAPP_MESSAGE) },
  { label: "Fiche Google Maps", value: SITE.address.placeUrl },
  ...SOCIAL_LINKS.map((s) => ({ label: s.label, value: s.href })),
];

export default async function QrPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ ok, error }, codes, h] = await Promise.all([searchParams, listQrCodes(), headers()]);
  // Adresse de ce serveur, pour tester la redirection (ex. en local).
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host") ?? "localhost:3000"}`;

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-[family-name:var(--font-outfit)] text-2xl font-extrabold text-slate-900">
        Codes QR
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Codes QR dynamiques à imprimer (vitrine, cartes de visite, flyers, véhicules…).
      </p>

      <div className="mt-6">
        <Notice error={error} success={ok} />
      </div>

      <section className="admin-card flex gap-3 border-emerald-200 bg-emerald-50/60">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <div className="text-sm text-emerald-900">
          <p className="font-bold">Comment ça marche</p>
          <p className="mt-1">
            Chaque code contient une adresse <strong>permanente</strong> ({QR_PRODUCTION_URL}/q/…) qui ne change
            jamais : un code imprimé reste valable pour toujours. Vous pouvez changer à tout moment <strong>où il
            mène</strong> (destination), ses couleurs et son nom, sans réimprimer. Un code désactivé renvoie vers la
            page d&apos;accueil : un scan n&apos;aboutit jamais à une erreur.
          </p>
        </div>
      </section>

      {isQrTestDomain && (
        <p className="mt-4 flex gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          Mode test : les codes pointent vers {qrPublicUrl("…")} (variable QR_BASE_URL). Ne les imprimez pas :
          retirez QR_BASE_URL pour revenir au domaine officiel.
        </p>
      )}

      <section className="admin-card mt-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Plus className="h-4 w-4" />
          Nouveau code QR
        </h2>
        <form action={createQr} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_11rem_auto] sm:items-end">
          <label className="block">
            <span className="admin-label">Nom *</span>
            <input name="label" required maxLength={120} className="admin-input mt-1" placeholder="ex. Vitrine de l'atelier" />
          </label>
          <label className="block">
            <span className="admin-label">Destination *</span>
            <input name="target" required list="qr-presets" defaultValue="/" className="admin-input mt-1 font-mono text-[13px]" />
            <datalist id="qr-presets">
              {PRESETS.map((p) => (
                <option key={p.label} value={p.value}>
                  {p.label}
                </option>
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="admin-label">Code (optionnel)</span>
            <input name="code" maxLength={40} pattern="[a-zA-Z0-9\-]{3,40}" className="admin-input mt-1 font-mono text-[13px]" placeholder="ex. vitrine" />
          </label>
          <SubmitButton>
            <QrCode className="h-4 w-4" />
            Créer
          </SubmitButton>
        </form>
        <p className="mt-2 text-xs text-slate-500">
          Le code (la fin de l&apos;adresse, ex. /q/vitrine) est définitif une fois créé. Laissé vide, un code court
          est généré.
        </p>
      </section>

      <ul className="mt-6 space-y-6">
        {codes.map((qr) => (
          <li key={qr.id} id={`qr-${qr.code}`} className={cn("admin-card scroll-mt-6", !qr.isActive && "bg-slate-50")}>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">{qr.label}</h2>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold",
                  qr.isActive ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600",
                )}
              >
                {qr.isActive ? "Actif" : "Désactivé → accueil"}
              </span>
              <span className="ml-auto text-xs text-slate-500">
                Créé le{" "}
                {new Date(qr.createdAt).toLocaleDateString("fr-TN", { dateStyle: "medium", timeZone: "Africa/Tunis" })}
              </span>
            </div>
            <QrEditor
              qr={qr}
              matrix={qrMatrix(qrPublicUrl(qr.code))}
              publicUrl={qrPublicUrl(qr.code)}
              testUrl={`${origin}/q/${qr.code}`}
              presets={PRESETS}
            />
            {qr.scans === 0 && (
              <div className="mt-3 flex justify-end">
                <ConfirmForm
                  action={deleteQr}
                  fields={{ id: qr.id }}
                  confirmMessage={`Supprimer le code QR « ${qr.label} » ? (jamais scanné)`}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Supprimer
                </ConfirmForm>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
