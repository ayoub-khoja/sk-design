import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { DeleteForm, Notice, SubmitButton } from "@/components/admin/ui";
import { listPartners, type AdminPartner } from "@/lib/data/admin";
import { cn } from "@/lib/utils";
import { createPartner, deletePartner, updatePartner } from "./actions";

/** Aperçu identique au cadre du bandeau de l'accueil (160 × 96 px). */
function LogoFrame({ partner }: { partner: Pick<AdminPartner, "src" | "name" | "width" | "height" | "fill" | "bg"> }) {
  return (
    <span
      style={partner.bg ? { backgroundColor: partner.bg } : undefined}
      className="relative flex h-24 w-40 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-3 shadow-[0_12px_30px_-18px_rgba(9,9,11,0.35)] ring-1 ring-zinc-900/10"
    >
      {partner.src && (
        <Image
          src={partner.src}
          alt={`Logo ${partner.name}`}
          width={partner.width}
          height={partner.height}
          sizes="160px"
          className={cn(
            "max-h-full w-auto object-contain",
            partner.fill && "absolute inset-0 h-full w-full object-cover",
          )}
        />
      )}
    </span>
  );
}

function StyleFields({ partner }: { partner?: AdminPartner }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-700">
      <label className="flex items-center gap-2">
        <input type="checkbox" name="bg_on" defaultChecked={Boolean(partner?.bg)} className="h-4 w-4 accent-zinc-900" />
        Fond coloré
        <input
          type="color"
          name="bg"
          defaultValue={partner?.bg || "#1a1f31"}
          aria-label="Couleur du fond"
          className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
        />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="fill" defaultChecked={partner?.fill ?? false} className="h-4 w-4 accent-zinc-900" />
        Remplir tout le cadre
      </label>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="is_visible"
          defaultChecked={partner?.isVisible ?? true}
          className="h-4 w-4 accent-zinc-900"
        />
        Affiché sur le site
      </label>
    </div>
  );
}

export default async function PartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ ok, error }, partners] = await Promise.all([searchParams, listPartners()]);
  const visible = partners.filter((p) => p.isVisible).length;

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-[family-name:var(--font-outfit)] text-2xl font-extrabold text-slate-900">
        Partenaires
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Logos du bandeau « Ils nous font confiance » de l&apos;accueil. Ils défilent dans l&apos;ordre choisi ;
        décochez « Affiché sur le site » pour masquer un logo sans le supprimer.
      </p>

      <div className="mt-6">
        <Notice error={error} success={ok} />
      </div>

      <section className="admin-card">
        <h2 className="text-base font-bold text-slate-900">Nouveau partenaire</h2>
        <form action={createPartner} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_110px]">
            <label className="block">
              <span className="admin-label">Nom *</span>
              <input name="name" required maxLength={120} className="admin-input mt-1" placeholder="ex. Fares Food" />
            </label>
            <label className="block">
              <span className="admin-label">Logo * (PNG, JPG, WebP ou SVG, 5 Mo max)</span>
              <input
                type="file"
                name="logo"
                required
                accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
                className="admin-input mt-1 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-sm file:font-semibold"
              />
            </label>
            <label className="block">
              <span className="admin-label">Ordre</span>
              <input name="sort_order" type="number" defaultValue={partners.length + 1} className="admin-input mt-1" />
            </label>
          </div>
          <StyleFields />
          <p className="text-xs text-slate-500">
            Conseil : un logo sur fond transparent (PNG) rend mieux. Pour un logo clair, cochez « Fond coloré ».
          </p>
          <SubmitButton pendingLabel="Envoi…">
            <ImagePlus className="h-4 w-4" />
            Ajouter
          </SubmitButton>
        </form>
      </section>

      <section className="admin-card mt-6">
        <h2 className="text-base font-bold text-slate-900">
          {partners.length} partenaire(s) · {visible} affiché(s)
        </h2>
        {partners.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            Aucun partenaire : le bandeau est masqué sur le site.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {partners.map((p) => (
              <li key={p.id} className={cn("py-5", !p.isVisible && "opacity-60")}>
                <form action={updatePartner} className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <input type="hidden" name="id" value={p.id} />
                  <LogoFrame partner={p} />
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-[1fr_1fr_90px]">
                      <label className="block">
                        <span className="admin-label">Nom</span>
                        <input name="name" required maxLength={120} defaultValue={p.name} className="admin-input mt-1" />
                      </label>
                      <label className="block">
                        <span className="admin-label">Remplacer le logo</span>
                        <input
                          type="file"
                          name="logo"
                          accept="image/png,image/jpeg,image/webp,image/avif,image/svg+xml"
                          className="admin-input mt-1 text-xs file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-xs file:font-semibold"
                        />
                      </label>
                      <label className="block">
                        <span className="admin-label">Ordre</span>
                        <input name="sort_order" type="number" defaultValue={p.sortOrder} className="admin-input mt-1" />
                      </label>
                    </div>
                    <StyleFields partner={p} />
                    <div className="flex items-center justify-between gap-3">
                      <SubmitButton variant="ghost">Enregistrer</SubmitButton>
                    </div>
                  </div>
                </form>
                <div className="mt-2 flex justify-end">
                  <DeleteForm
                    action={deletePartner}
                    id={p.id}
                    confirmMessage={`Supprimer le partenaire « ${p.name} » ?`}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
