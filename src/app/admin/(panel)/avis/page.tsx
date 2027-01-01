import { Plus, Star } from "lucide-react";
import { DeleteForm, Notice, SubmitButton } from "@/components/admin/ui";
import { listReviews, type AdminReview } from "@/lib/data/admin";
import { cn } from "@/lib/utils";
import { createReview, deleteReview, updateReview } from "./actions";

function ReviewFields({ review, nextOrder }: { review?: AdminReview; nextOrder?: number }) {
  return (
    <>
      <label className="block">
        <span className="admin-label">Texte de l&apos;avis *</span>
        <textarea
          name="quote"
          required
          rows={3}
          maxLength={600}
          defaultValue={review?.quote}
          className="admin-input mt-1"
          placeholder="ex. Enseigne livrée et posée dans les délais, finition impeccable."
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_130px_90px]">
        <label className="block">
          <span className="admin-label">Nom du client *</span>
          <input name="name" required maxLength={80} defaultValue={review?.name} className="admin-input mt-1" placeholder="ex. Karim Saafi" />
        </label>
        <label className="block">
          <span className="admin-label">Activité / fonction</span>
          <input name="role" maxLength={120} defaultValue={review?.role} className="admin-input mt-1" placeholder="ex. Gérant de restaurant" />
        </label>
        <label className="block">
          <span className="admin-label">Note</span>
          <select name="rating" defaultValue={review?.rating ?? 5} className="admin-input mt-1">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {"★".repeat(n)}
                {"☆".repeat(5 - n)} ({n}/5)
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="admin-label">Ordre</span>
          <input name="sort_order" type="number" defaultValue={review?.sortOrder ?? nextOrder} className="admin-input mt-1" />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="is_visible" defaultChecked={review?.isVisible ?? true} className="h-4 w-4 accent-zinc-900" />
        Affiché sur le site
      </label>
    </>
  );
}

export default async function ReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ ok, error }, reviews] = await Promise.all([searchParams, listReviews()]);
  const visible = reviews.filter((r) => r.isVisible).length;

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-[family-name:var(--font-outfit)] text-2xl font-extrabold text-slate-900">
        Avis clients
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Avis affichés dans la section « Ils parlent de leur projet » de l&apos;accueil (3 par ligne), dans l&apos;ordre
        choisi.
      </p>

      <div className="mt-6">
        <Notice error={error} success={ok} />
      </div>

      <section className="admin-card">
        <h2 className="text-base font-bold text-slate-900">Nouvel avis</h2>
        <form action={createReview} className="mt-4 space-y-4">
          <ReviewFields nextOrder={reviews.length + 1} />
          <SubmitButton>
            <Plus className="h-4 w-4" />
            Ajouter l&apos;avis
          </SubmitButton>
        </form>
      </section>

      <section className="admin-card mt-6">
        <h2 className="text-base font-bold text-slate-900">
          {reviews.length} avis · {visible} affiché(s)
        </h2>
        {reviews.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">Aucun avis : la section est masquée sur le site.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {reviews.map((r) => (
              <li key={r.id} className={cn("py-5", !r.isVisible && "opacity-60")}>
                <div className="mb-3 flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-sm font-bold text-white">
                    {r.initial}
                  </span>
                  <span className="flex gap-0.5" aria-label={`${r.rating} sur 5`}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        aria-hidden
                        className={cn("h-4 w-4", i < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300")}
                      />
                    ))}
                  </span>
                  {!r.isVisible && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      Masqué
                    </span>
                  )}
                </div>
                <form action={updateReview} className="space-y-3">
                  <input type="hidden" name="id" value={r.id} />
                  <ReviewFields review={r} />
                  <SubmitButton variant="ghost">Enregistrer</SubmitButton>
                </form>
                <div className="mt-2 flex justify-end">
                  <DeleteForm
                    action={deleteReview}
                    id={r.id}
                    confirmMessage={`Supprimer l'avis de « ${r.name} » ?`}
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
