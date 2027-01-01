"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, ExternalLink, Lock } from "lucide-react";
import { updateQr } from "@/app/admin/(panel)/qr/actions";
import { SubmitButton } from "@/components/admin/ui";
import type { AdminQr } from "@/lib/data/admin";
import { qrStyleQuery } from "@/lib/qr/params";
import {
  CORNER_LABELS,
  DOT_LABELS,
  QR_CORNER_STYLES,
  QR_DOT_STYLES,
  qrColorProblem,
  renderQrSvg,
  type QrMatrix,
  type QrStyle,
} from "@/lib/qr/render";
import { cn } from "@/lib/utils";

export type QrPreset = { label: string; value: string };

/** Associations de couleurs prêtes à l'emploi. */
const THEMES: { name: string; style: Pick<QrStyle, "fg" | "bg" | "corner"> }[] = [
  { name: "SK Design", style: { fg: "#09090b", bg: "#ffffff", corner: "#d4202c" } },
  { name: "Noir", style: { fg: "#000000", bg: "#ffffff", corner: "#000000" } },
  { name: "Bleu", style: { fg: "#0b3d91", bg: "#ffffff", corner: "#0b6fa8" } },
  { name: "Magenta", style: { fg: "#3b0a2a", bg: "#ffffff", corner: "#b81d68" } },
  { name: "Vert", style: { fg: "#064e3b", bg: "#ffffff", corner: "#047857" } },
];

export function QrEditor({
  qr,
  matrix,
  publicUrl,
  testUrl,
  presets,
}: {
  qr: AdminQr;
  matrix: QrMatrix;
  /** Adresse permanente inscrite dans le code */
  publicUrl: string;
  /** Même adresse sur ce serveur (test en local) */
  testUrl: string;
  presets: QrPreset[];
}) {
  const [style, setStyle] = useState<QrStyle>(qr.style);
  const [target, setTarget] = useState(qr.target);
  const [copied, setCopied] = useState(false);

  const svg = useMemo(() => renderQrSvg(matrix, style, { logoHref: "/logo.png" }), [matrix, style]);
  const problem = qrColorProblem(style);
  const set = <K extends keyof QrStyle>(key: K, value: QrStyle[K]) =>
    setStyle((s) => ({ ...s, [key]: value }));

  const download = (format: "png" | "svg") =>
    `/admin/qr-download/${qr.id}?format=${format}&${qrStyleQuery(style)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Adresse du code QR :", publicUrl);
    }
  };

  return (
    <form action={updateQr} className="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)]">
      <input type="hidden" name="id" value={qr.id} />
      <input type="hidden" name="fg" value={style.fg} />
      <input type="hidden" name="bg" value={style.bg} />
      <input type="hidden" name="corner" value={style.corner} />
      <input type="hidden" name="dots" value={style.dots} />
      <input type="hidden" name="corners" value={style.corners} />

      {/* Aperçu en direct + téléchargements */}
      <div>
        <div
          className={cn(
            "overflow-hidden rounded-2xl ring-1 ring-slate-200 transition",
            !qr.isActive && "opacity-50 grayscale",
          )}
          // SVG généré par notre code (aucune donnée saisie n'y est insérée)
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="mt-3 grid grid-cols-2 gap-2">
          <a
            href={download("png")}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            PNG
          </a>
          <a
            href={download("svg")}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            <Download className="h-3.5 w-3.5" />
            SVG
          </a>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-slate-500">
          PNG 2048 px pour l&apos;impression, SVG pour l&apos;imprimeur (qualité infinie).
        </p>
      </div>

      <div className="min-w-0 space-y-4">
        {/* Adresse permanente : verrouillée */}
        <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Lock className="h-3.5 w-3.5" />
            Adresse permanente du code (ne change jamais)
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <code className="min-w-0 break-all font-mono text-sm font-semibold text-slate-900">{publicUrl}</code>
            <button
              type="button"
              onClick={copy}
              className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copié" : "Copier"}
            </button>
            <a
              href={testUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Tester
            </a>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block">
            <span className="admin-label">Nom (pour vous repérer)</span>
            <input name="label" required maxLength={120} defaultValue={qr.label} className="admin-input mt-1" />
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm font-medium text-slate-700">
            <input type="checkbox" name="is_active" defaultChecked={qr.isActive} className="h-4 w-4 accent-zinc-900" />
            Actif
          </label>
        </div>

        <div>
          <label className="block">
            <span className="admin-label">Destination (où mène le scan) — modifiable à tout moment</span>
            <input
              name="target"
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="admin-input mt-1 font-mono text-[13px]"
              placeholder="/realisations ou https://…"
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setTarget(p.value)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition",
                  target === p.value
                    ? "bg-zinc-900 text-white ring-zinc-900"
                    : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-100",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <fieldset className="space-y-3 rounded-xl border border-slate-200 p-3">
          <legend className="px-1 text-sm font-bold text-slate-900">Apparence</legend>

          <div className="flex flex-wrap gap-1.5">
            {THEMES.map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => setStyle((s) => ({ ...s, ...t.style }))}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              >
                <span className="h-3 w-3 rounded-full" style={{ background: t.style.fg }} />
                <span className="-ml-2.5 h-3 w-3 rounded-full ring-1 ring-white" style={{ background: t.style.corner }} />
                {t.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-4">
            {(
              [
                ["fg", "Points"],
                ["corner", "Coins"],
                ["bg", "Fond"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="color"
                  value={style[key]}
                  onChange={(e) => set(key, e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
                {label}
              </label>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="text-xs font-semibold text-slate-500">Forme des points</span>
              <div className="mt-1 flex gap-1">
                {QR_DOT_STYLES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => set("dots", d)}
                    className={cn(
                      "flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold ring-1",
                      style.dots === d ? "bg-zinc-900 text-white ring-zinc-900" : "bg-white text-slate-600 ring-slate-200",
                    )}
                  >
                    {DOT_LABELS[d]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500">Forme des coins</span>
              <div className="mt-1 flex gap-1">
                {QR_CORNER_STYLES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => set("corners", c)}
                    className={cn(
                      "flex-1 rounded-lg px-2 py-1.5 text-xs font-semibold ring-1",
                      style.corners === c ? "bg-zinc-900 text-white ring-zinc-900" : "bg-white text-slate-600 ring-slate-200",
                    )}
                  >
                    {CORNER_LABELS[c]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              name="logo"
              checked={style.logo}
              onChange={(e) => set("logo", e.target.checked)}
              className="h-4 w-4 accent-zinc-900"
            />
            Logo SK Design au centre
          </label>

          {problem && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {problem}
            </p>
          )}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton disabled={Boolean(problem)}>{problem ? "Couleurs à corriger" : "Enregistrer"}</SubmitButton>
          <p className="text-xs text-slate-500">
            {qr.scans} scan{qr.scans > 1 ? "s" : ""}
            {qr.lastScanAt &&
              ` · dernier le ${new Date(qr.lastScanAt).toLocaleString("fr-TN", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Tunis" })}`}
          </p>
        </div>
      </div>
    </form>
  );
}
