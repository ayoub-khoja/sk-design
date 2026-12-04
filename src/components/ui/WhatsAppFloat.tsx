import { WhatsAppIcon } from "@/components/ui/SocialLinks";
import { SITE, WHATSAPP_MESSAGE } from "@/constants/site";
import { whatsappUrl } from "@/lib/utils";

/**
 * Bouton WhatsApp flottant (bas à gauche, toujours visible) : ouvre une
 * conversation avec l'agence, message pré-rempli. Composant serveur, sans JS.
 */
export function WhatsAppFloat() {
  return (
    <a
      href={whatsappUrl(SITE.phones[0], WHATSAPP_MESSAGE)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter l'agence sur WhatsApp"
      className="group fixed bottom-5 left-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#15803d] text-white shadow-[0_15px_35px_-10px_rgba(21,128,61,0.65)] ring-4 ring-white transition-all duration-300 hover:-translate-y-1 hover:bg-[#166534] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#15803d] sm:bottom-8 sm:left-8 sm:h-14 sm:w-14"
    >
      <WhatsAppIcon className="h-6 w-6 sm:h-7 sm:w-7" />
      {/* Infobulle (souris uniquement) */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-full ml-3 hidden whitespace-nowrap rounded-lg bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition duration-200 group-hover:opacity-100 sm:block"
      >
        Écrivez-nous sur WhatsApp
      </span>
    </a>
  );
}
