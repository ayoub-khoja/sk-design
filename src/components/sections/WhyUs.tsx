"use client";

import Image from "next/image";
import { CheckCircle2, Clock, PenTool, Sun, UserRound } from "lucide-react";
import { AnimateIn } from "@/components/ui/AnimateIn";
import { InkSwoosh } from "@/components/ui/InkSwoosh";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { WHY_FEATURES } from "@/constants/content";
import { PHOTOS } from "@/constants/photos";
import { SITE } from "@/constants/site";
import { accentAt } from "@/lib/accents";
import { cn } from "@/lib/utils";

const ICONS = {
  clock: Clock,
  pen: PenTool,
  sun: Sun,
  user: UserRound,
};

export function WhyUs() {
  const years = new Date().getFullYear() - SITE.foundedYear;

  return (
    <section id="pourquoi" className="relative scroll-mt-24 overflow-hidden bg-[#fbf9f9] py-12 lg:py-16">
      <InkSwoosh className="-right-16 bottom-0 h-44 w-[50%] opacity-60" />

      <div className="relative mx-auto grid max-w-7xl gap-14 px-4 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16 lg:px-6">
        {/* Photo encadrée, avec un aplat rouge incliné derrière */}
        <AnimateIn className="relative mx-auto w-full max-w-md lg:max-w-none">
          <div aria-hidden className="absolute -right-3 -top-3 h-[92%] w-[92%] rotate-3 rounded-[2rem] bg-gradient-to-br from-brand-600 to-ink-magenta opacity-90" />
          <div className="relative aspect-[4/5] -rotate-2 overflow-hidden rounded-[2rem] bg-zinc-200 shadow-2xl ring-4 ring-white">
            <Image
              src={PHOTOS.facadeCentreFormation}
              alt="Façade et lettres en relief réalisées par SK Design pour un centre de formation"
              fill
              sizes="(max-width: 1024px) 90vw, 40vw"
              className="object-cover"
            />
            {/* Sceau tournant : texte en cercle autour du logo */}
            <div className="absolute left-4 top-4 h-28 w-28 rounded-full bg-white/95 shadow-xl backdrop-blur sm:h-32 sm:w-32">
              <svg
                viewBox="0 0 120 120"
                className="seal-spin absolute inset-0 h-full w-full"
                role="img"
                aria-label={`SK Design, ${years} ans de savoir-faire depuis ${SITE.foundedYear}`}
              >
                <defs>
                  <path id="seal-ring" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
                </defs>
                <text className="fill-zinc-900 text-[9.5px] font-bold uppercase">
                  <textPath href="#seal-ring" textLength={286} lengthAdjust="spacing">
                    {`depuis ${SITE.foundedYear} • ${years} ans de savoir-faire • `}
                  </textPath>
                </text>
              </svg>
              <span aria-hidden className="absolute inset-[26%] overflow-hidden rounded-full ring-2 ring-brand-600/80">
                <Image src={SITE.logo} alt="" fill sizes="64px" className="object-cover" />
              </span>
            </div>
            <div className="absolute inset-x-4 bottom-4 flex items-start gap-3 rounded-2xl bg-zinc-950/85 p-4 text-white backdrop-blur">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-500" />
              <span className="leading-snug">
                <span className="block text-sm font-semibold">
                  Habillage de façade — Centre de formation
                </span>
                <span className="block text-xs text-white/70">
                  Lettres en relief, enseigne et signalétique, posées par notre équipe.
                </span>
              </span>
            </div>
          </div>
        </AnimateIn>

        <div>
          <AnimateIn>
            <SectionHeading
              eyebrow={`À propos · Depuis ${SITE.foundedYear}`}
              title={
                <>
                  Un seul interlocuteur,
                  <br />
                  de l&apos;idée à la pose.
                </>
              }
              underline
              lede={`Depuis ${SITE.foundedYear}, notre agence de Sayada conçoit, imprime et pose enseignes, vitrines et supports publicitaires pour les commerces et entreprises de toute la Tunisie : production dans nos propres ateliers, contrôle qualité à chaque étape et suivi direct avec l'équipe qui fabrique votre projet.`}
            />
          </AnimateIn>

          <AnimateIn delay={0.05}>
            <dl className="mt-8 grid grid-cols-3 divide-x divide-zinc-200 rounded-2xl bg-white py-4 shadow-[0_20px_50px_-35px_rgba(9,9,11,0.35)] ring-1 ring-zinc-100">
              {[
                { value: String(SITE.foundedYear), label: "Création de l'agence" },
                { value: `${years} ans`, label: "d'expérience" },
                { value: "100 %", label: "réalisé en interne" },
              ].map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse items-center px-2 text-center">
                  <dt className="mt-1 text-xs leading-tight text-zinc-600 sm:text-sm">{stat.label}</dt>
                  <dd className="font-[family-name:var(--font-outfit)] text-2xl font-extrabold text-brand-600 sm:text-3xl">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </AnimateIn>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {WHY_FEATURES.map((feature, i) => {
              const Icon = ICONS[feature.icon];
              const accent = accentAt(i);
              return (
                <AnimateIn key={feature.title} delay={0.06 * i} className="h-full">
                  <div className="relative flex h-full gap-4 rounded-2xl bg-white p-5 shadow-[0_20px_50px_-35px_rgba(9,9,11,0.35)] ring-1 ring-zinc-100">
                    <span className={cn("absolute left-5 top-0 h-1 w-12 rounded-b-full", accent.bar)} />
                    <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", accent.soft, accent.text)}>
                      <Icon className="h-6 w-6" />
                    </span>
                    <div>
                      <h3 className="font-[family-name:var(--font-outfit)] text-base font-bold text-zinc-950">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                </AnimateIn>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
