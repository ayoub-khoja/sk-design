"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { Film, ImageIcon } from "lucide-react";
import { saveVideo, type VideoState } from "@/app/admin/(panel)/video/actions";

const MAX_VIDEO = 50 * 1024 * 1024;

type Current = { src: string; poster: string; label: string; custom: boolean };

const revoke = (item: { url: string } | null) => {
  if (item) URL.revokeObjectURL(item.url);
};

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} Mo`;

/**
 * Capture une image de la vidéo (à 1 s) pour servir d'affiche : elle
 * s'affiche instantanément sur le site, avant le chargement de la vidéo.
 */
function capturePoster(url: string): Promise<{ blob: Blob; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;
    const fail = () => resolve(null);
    video.onerror = fail;
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(1, (video.duration || 2) / 2);
    };
    video.onseeked = () => {
      const scale = Math.min(1, 1080 / video.videoWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return fail();
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => resolve(blob ? { blob, width: video.videoWidth, height: video.videoHeight } : null),
        "image/webp",
        0.85,
      );
    };
    setTimeout(fail, 15000);
  });
}

export function VideoForm({ current }: { current: Current }) {
  const [state, action, pending] = useActionState<VideoState, FormData>(saveVideo, {});
  const [video, setVideo] = useState<{ file: File; url: string } | null>(null);
  const [autoPoster, setAutoPoster] = useState<{ blob: Blob; url: string } | null>(null);
  const [customPoster, setCustomPoster] = useState<{ file: File; url: string } | null>(null);
  const [ratioWarning, setRatioWarning] = useState("");
  const [capturing, setCapturing] = useState(false);
  const posterInput = useRef<HTMLInputElement>(null);

  // Libère les aperçus locaux.
  useEffect(() => () => revoke(video), [video]);
  useEffect(() => () => revoke(autoPoster), [autoPoster]);
  useEffect(() => () => revoke(customPoster), [customPoster]);

  const onVideo = async (file: File | undefined) => {
    setRatioWarning("");
    setAutoPoster(null);
    if (!file) return setVideo(null);
    if (file.size > MAX_VIDEO) {
      window.alert(`Cette vidéo fait ${mb(file.size)} : 50 Mo maximum. Compressez-la avant l'envoi.`);
      return;
    }
    const url = URL.createObjectURL(file);
    setVideo({ file, url });
    setCapturing(true);
    const shot = await capturePoster(url);
    setCapturing(false);
    if (!shot) return;
    setAutoPoster({ blob: shot.blob, url: URL.createObjectURL(shot.blob) });
    const ratio = shot.width / shot.height;
    if (Math.abs(ratio - 0.8) > 0.12) {
      setRatioWarning(
        `Cette vidéo est au format ${shot.width}×${shot.height}. Sur le site, elle est affichée en vertical 4:5 : ` +
          "les bords seront rognés. Idéal : 1080×1350.",
      );
    }
  };

  const previewSrc = video?.url ?? current.src;
  const previewPoster = customPoster?.url ?? autoPoster?.url ?? (video ? undefined : current.poster || undefined);

  return (
    <form
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]"
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        formData.delete("poster");
        if (customPoster) formData.set("poster", customPoster.file);
        else if (autoPoster) formData.set("poster", new File([autoPoster.blob], "affiche.webp", { type: "image/webp" }));
        startTransition(() => action(formData));
      }}
    >
      <div className="space-y-5">
        {state.error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-600 transition hover:border-zinc-900 hover:bg-slate-50">
          <Film className="h-6 w-6 text-slate-400" />
          <span className="font-semibold">
            {video ? `${video.file.name} · ${mb(video.file.size)}` : current.custom ? "Remplacer la vidéo" : "Choisir une nouvelle vidéo"}
          </span>
          <span className="text-xs text-slate-500">MP4 ou WebM, 50 Mo max · vertical 4:5 conseillé (1080×1350), sans son</span>
          <input
            type="file"
            name="video"
            accept="video/mp4,video/webm"
            className="sr-only"
            onChange={(e) => onVideo(e.target.files?.[0])}
          />
        </label>

        {ratioWarning && (
          <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">{ratioWarning}</p>
        )}

        <div>
          <span className="admin-label">Image d&apos;affiche (avant la lecture)</span>
          <p className="mt-0.5 text-xs text-slate-500">
            {capturing
              ? "Capture d'une image de la vidéo…"
              : autoPoster && !customPoster
                ? "Une image de la vidéo a été capturée automatiquement. Vous pouvez en choisir une autre."
                : "Affichée instantanément, pendant le chargement de la vidéo."}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => posterInput.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              <ImageIcon className="h-4 w-4" />
              Choisir une image
            </button>
            {customPoster && (
              <button
                type="button"
                onClick={() => setCustomPoster(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-900"
              >
                Retirer ({customPoster.file.name})
              </button>
            )}
            <input
              ref={posterInput}
              type="file"
              name="poster"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setCustomPoster(f ? { file: f, url: URL.createObjectURL(f) } : null);
              }}
            />
          </div>
        </div>

        <label className="block">
          <span className="admin-label">Description de la vidéo (accessibilité et référencement)</span>
          <textarea
            name="label"
            rows={2}
            maxLength={300}
            defaultValue={current.label}
            className="admin-input mt-1"
          />
        </label>

        <button
          type="submit"
          disabled={pending || capturing}
          className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
        >
          {pending ? (video ? "Envoi de la vidéo… (ne fermez pas la page)" : "Enregistrement…") : "Enregistrer et publier"}
        </button>
      </div>

      {/* Aperçu au format du site (4:5) */}
      <div>
        <p className="admin-label mb-2">{video ? "Aperçu de la nouvelle vidéo" : "Vidéo actuelle"}</p>
        <div className="overflow-hidden rounded-[1.5rem] shadow-lg ring-4 ring-white">
          <video
            key={previewSrc}
            src={previewSrc}
            poster={previewPoster}
            muted
            loop
            playsInline
            controls
            preload="metadata"
            className="block aspect-[4/5] w-full bg-[#090a12] object-cover"
          />
        </div>
        {!video && !current.custom && (
          <p className="mt-2 text-xs text-slate-500">Vidéo d&apos;origine du site.</p>
        )}
      </div>
    </form>
  );
}
