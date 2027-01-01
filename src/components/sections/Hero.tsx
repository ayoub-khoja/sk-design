import { ArrowRight, Cog, Image as ImageIcon, MapPin, Send, ShieldCheck, Zap } from "lucide-react";
import { Hl } from "@/components/ui/Highlight";
import { InkSwoosh } from "@/components/ui/InkSwoosh";
import { Button } from "@/components/ui/Button";
import { HeroVideo } from "@/components/sections/HeroVideo";
import { SITE } from "@/constants/site";
import { getHeroVideo } from "@/lib/data/content";
import { cn } from "@/lib/utils";

const PROMISES = [
  { icon: Cog, title: "Fabrication", sub: "dans notre atelier", tile: "bg-brand-50 text-brand-600" },
  { icon: ShieldCheck, title: "Qualité", sub: "professionnelle", tile: "bg-ink-cyan/10 text-[#0b6fa8]" },
  { icon: Zap, title: "Délais", sub: "rapides", tile: "bg-ink-yellow/15 text-[#8a6400]" },
  { icon: MapPin, title: "Pose", sub: "dans toute la Tunisie", tile: "bg-ink-magenta/10 text-[#b81d68]" },
];

/** Délai d'animation CSS (le contenu reste visible pendant l'animation). */
const delay = (i: number) => ({ animationDelay: `${i * 70}ms` });

/** Composant serveur ; seule la vidéo (HeroVideo) est un composant client. */
export async function Hero() {
  // Vidéo choisie dans l'admin (Vidéo d'accueil), sinon la vidéo d'origine.
  const video = await getHeroVideo();

  return (
    <section id="accueil" className="relative overflow-hidden bg-[#fbf9f9]">
      {/* Halos aux couleurs d'encre du logo */}
      <div className="pointer-events-none absolute -right-24 -top-32 h-[30rem] w-[30rem] rounded-full bg-ink-cyan/15 blur-3xl" />
      <div className="pointer-events-none absolute right-1/4 top-1/3 h-80 w-80 rounded-full bg-ink-magenta/10 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 bottom-10 h-96 w-96 rounded-full bg-ink-yellow/15 blur-3xl" />

      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 pb-12 pt-7 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-10 lg:px-6 lg:pb-16 lg:pt-12">
        <div>
          {/* Titre principal (h1) : mots-clés + ville, puis le slogan */}
          <h1>
            <span
              className="rise-in inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600"
              style={delay(0)}
            >
              <span aria-hidden className="ink-ribbon h-1 w-8 rounded-full" />
              Impression &amp; signalétique professionnelle · {SITE.address.city}, {SITE.address.region}
            </span>
            <span
              className="rise-in mt-4 block font-[family-name:var(--font-outfit)] text-[clamp(1.55rem,7.2vw,2.6rem)] font-extrabold leading-[1.12] tracking-tight text-zinc-950 sm:mt-5 sm:text-5xl sm:leading-[1.08] lg:text-[2.75rem] xl:text-[3.2rem]"
              style={delay(1)}
            >
              {/* Deux lignes sur tous les écrans */}
              <span className="whitespace-nowrap">
                Donnez de la <Hl italic={false}>visibilité</Hl>
              </span>
              <br />
              <span className="whitespace-nowrap">à vos projets et idées.</span>
            </span>
          </h1>

          <p
            className="rise-in mt-4 max-w-xl text-pretty text-[15px] leading-relaxed text-zinc-600 sm:mt-6 sm:text-lg"
            style={delay(2)}
          >
            Nous concevons, fabriquons et posons vos supports de
            communication : enseignes, habillage de vitrines, impression grand
            format, PLV et objets publicitaires.
          </p>

          {/* Les deux boutons restent côte à côte, même sur mobile */}
          <div className="rise-in mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:items-center sm:gap-3" style={delay(3)}>
            <Button href="/devis" className="!gap-1.5 !px-3 !py-3 sm:!gap-2 sm:!px-6 sm:!py-3.5">
              <Send className="h-4 w-4 shrink-0" />
              <span className="sm:hidden">Devis gratuit</span>
              <span className="hidden sm:inline">Demander un devis gratuit</span>
            </Button>
            <Button href="/realisations" variant="ghost" className="!gap-1.5 !px-3 !py-3 sm:!gap-2 sm:!px-6 sm:!py-3.5">
              <ImageIcon className="h-4 w-4 shrink-0" />
              <span className="sm:hidden">Réalisations</span>
              <span className="hidden sm:inline">Voir nos réalisations</span>
              <ArrowRight className="hidden h-4 w-4 sm:block" />
            </Button>
          </div>
          <p className="rise-in mt-3 text-xs text-zinc-500" style={delay(3)}>
            Sans engagement · Simulation avant fabrication
          </p>

          <ul
            className="rise-in mt-7 grid max-w-xl grid-cols-2 gap-y-5 sm:mt-10 sm:grid-cols-4 sm:divide-x sm:divide-zinc-200"
            style={delay(4)}
          >
            {PROMISES.map(({ icon: Icon, title, sub, tile }) => (
              <li key={title} className="flex flex-col items-center gap-2.5 px-2 text-center">
                <span className={cn("flex h-11 w-11 items-center justify-center rounded-xl", tile)}>
                  <Icon aria-hidden className="h-5 w-5" />
                </span>
                <span className="text-[13px] leading-snug text-zinc-700">
                  <span className="block font-semibold text-zinc-900">{title}</span>
                  {sub}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Visuel : vidéo de présentation SK Design (format 4:5) */}
        <div className="rise-in relative mx-auto w-full max-w-sm sm:max-w-md lg:max-w-[25rem] xl:max-w-[27rem]" style={delay(2)}>
          <InkSwoosh className="-bottom-12 -left-28 h-44 w-[150%] opacity-90" />
          <div aria-hidden className="absolute -right-3 -top-3 h-full w-full rotate-3 rounded-[2rem] bg-gradient-to-br from-brand-600 to-ink-magenta opacity-90" />
          <div className="relative overflow-hidden rounded-[2rem] shadow-[0_35px_80px_-35px_rgba(9,9,11,0.6)] ring-4 ring-white">
            <HeroVideo src={video.src} poster={video.poster} label={video.label} />
          </div>
        </div>
      </div>
    </section>
  );
}
