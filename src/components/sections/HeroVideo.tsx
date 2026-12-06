"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const VIDEO_SRC = "/videos/skdesign-video.mp4";
const POSTER_SRC = "/videos/skdesign-video-poster.webp";

/**
 * Vidéo de présentation à côté du titre (format 4:5, sans son).
 * - L'affiche (poster) s'affiche tout de suite ; la vidéo (≈ 10 Mo) ne se
 *   charge qu'une fois la page chargée, pour ne pas ralentir l'affichage.
 * - Lecture auto en boucle, mise en pause hors écran.
 * - Pas de lecture auto si « réduire les animations » ou « économie de
 *   données » est activé : le visiteur lance la vidéo avec le bouton.
 */
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string | undefined>();
  const [playing, setPlaying] = useState(false);
  // false = le visiteur a mis en pause : on ne relance pas automatiquement.
  const wantsPlay = useRef(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
      ?.saveData;
    if (reduce || saveData) {
      wantsPlay.current = false;
      return;
    }
    const start = () => setSrc(VIDEO_SRC);
    if (document.readyState === "complete") {
      start();
      return;
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  // Pause quand la vidéo sort de l'écran, reprise quand elle revient.
  useEffect(() => {
    const video = ref.current;
    if (!video || !src) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && wantsPlay.current) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, [src]);

  const toggle = () => {
    const video = ref.current;
    if (!video) return;
    if (!src) {
      wantsPlay.current = true;
      setSrc(VIDEO_SRC);
      return;
    }
    if (video.paused) {
      wantsPlay.current = true;
      video.play().catch(() => {});
    } else {
      wantsPlay.current = false;
      video.pause();
    }
  };

  return (
    <div className="relative">
      <video
        ref={ref}
        src={src}
        poster={POSTER_SRC}
        muted
        loop
        playsInline
        autoPlay={Boolean(src)}
        preload="none"
        aria-label="Vidéo de présentation SK Design : nos réalisations en enseignes, vitrines et impression, et nos coordonnées"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="block aspect-[4/5] w-full bg-[#090a12] object-cover"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Mettre la vidéo en pause" : "Lire la vidéo"}
        className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
    </div>
  );
}
