import { RotateCcw } from "lucide-react";
import { Notice } from "@/components/admin/ui";
import { VideoForm } from "@/components/admin/VideoForm";
import { ConfirmForm } from "@/components/admin/ConfirmForm";
import { getVideoSetting } from "@/lib/data/admin";
import { resetVideo } from "./actions";

export default async function VideoPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ ok, error }, current] = await Promise.all([searchParams, getVideoSetting()]);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-[family-name:var(--font-outfit)] text-2xl font-extrabold text-slate-900">
        Vidéo d&apos;accueil
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Vidéo affichée à côté du titre, en haut de la page d&apos;accueil. Elle tourne en boucle, sans son.
      </p>

      <div className="mt-6">
        <Notice error={error} success={ok} />
      </div>

      <section className="admin-card">
        <VideoForm key={current.updatedAt} current={current} />
      </section>

      {current.custom && (
        <section className="admin-card mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Vidéo d&apos;origine</h2>
            <p className="mt-1 text-sm text-slate-500">
              Vidéo actuelle : {current.name || "vidéo envoyée"}
              {current.size ? ` (${(current.size / 1024 / 1024).toFixed(1).replace(".", ",")} Mo)` : ""}. Vous pouvez
              remettre la vidéo d&apos;origine du site à tout moment.
            </p>
          </div>
          <ConfirmForm
            action={resetVideo}
            confirmMessage="Remettre la vidéo d'origine ? La vidéo envoyée sera supprimée."
            className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
          >
            <RotateCcw className="h-4 w-4" />
            Remettre la vidéo d&apos;origine
          </ConfirmForm>
        </section>
      )}
    </div>
  );
}
