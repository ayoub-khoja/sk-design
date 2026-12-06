"use client";

import { motion } from "framer-motion";
import { Factory, MonitorSmartphone, Ruler, Truck } from "lucide-react";
import { AnimateIn } from "@/components/ui/AnimateIn";
import { Hl } from "@/components/ui/Highlight";
import { InkSwoosh } from "@/components/ui/InkSwoosh";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { STEPS } from "@/constants/services";
import { accentAt } from "@/lib/accents";
import { cn } from "@/lib/utils";

const STEP_ICONS = [Ruler, MonitorSmartphone, Factory, Truck];

/** Les 4 étapes d'un projet, de la prise de cotes à la pose. */
export function Process() {
  return (
    <section className="relative overflow-hidden bg-[#fbf9f9] py-12 lg:py-16">
      <InkSwoosh className="-right-16 bottom-0 h-48 w-[55%] opacity-70" />

      <div className="relative mx-auto max-w-7xl px-4 lg:px-6">
        <AnimateIn>
          <SectionHeading
            align="center"
            eyebrow="Comment ça marche"
            title={
              <>
                De votre idée à la pose, <Hl>en 4 étapes.</Hl>
              </>
            }
          />
        </AnimateIn>

        <div className="relative mt-9 sm:mt-14">
          {/* Fil qui relie les numéros (grand écran) */}
          <span aria-hidden className="ink-ribbon absolute left-[12.5%] right-[12.5%] top-0 hidden h-0.5 opacity-70 lg:block" />
        <ol className="relative grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4 lg:gap-6">
          {STEPS.map((step, i) => {
            const accent = accentAt(i);
            const Icon = STEP_ICONS[i] ?? Factory;
            return (
              <motion.li
                key={step.n}
                className="relative h-full pt-5 sm:pt-7"
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: 0.08 * i, ease: [0.22, 1, 0.36, 1] }}
              >
                  <span
                    className={cn(
                      "absolute left-1/2 top-0 z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl font-[family-name:var(--font-outfit)] text-base font-extrabold shadow-lg ring-[3px] ring-white sm:h-14 sm:w-14 sm:rounded-2xl sm:text-xl sm:ring-4",
                      accent.solid,
                    )}
                  >
                    {step.n}
                  </span>
                  <div className="relative flex h-full flex-col items-center overflow-hidden rounded-2xl bg-white px-3 pb-6 pt-7 text-center sm:rounded-[1.75rem] sm:px-6 sm:pb-10 sm:pt-10 shadow-[0_25px_60px_-35px_rgba(9,9,11,0.35)] ring-1 ring-zinc-100">
                    <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl sm:h-20 sm:w-20 sm:rounded-[1.75rem]", accent.soft)}>
                      <Icon className={cn("h-6 w-6 sm:h-9 sm:w-9", accent.text)} strokeWidth={1.6} />
                    </span>
                    <h3 className="mt-3 text-balance font-[family-name:var(--font-outfit)] text-sm font-bold leading-snug text-zinc-950 sm:mt-6 sm:text-lg">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 sm:mt-3 sm:text-sm">{step.text}</p>
                    {/* Coin coloré */}
                    <span
                      aria-hidden
                      className={cn("absolute -bottom-8 -right-8 h-14 w-20 rotate-[-18deg] rounded-[50%] sm:-bottom-10 sm:-right-10 sm:h-24 sm:w-32", accent.bar)}
                    />
                  </div>
              </motion.li>
            );
          })}
        </ol>
        </div>
      </div>
    </section>
  );
}
