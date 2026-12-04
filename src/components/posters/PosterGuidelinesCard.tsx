import React from "react";
import { Download, FileText, Info, Layers, Printer, Sparkles } from "lucide-react";
import { POSTER_SPEC } from "@/config/poster";

export function PosterGuidelinesCard({
  variant = "full",
}: {
  variant?: "full" | "compact" | "inline";
}) {
  if (variant === "inline") {
    return (
      <div className="mt-3 rounded-2xl border border-teal/35 bg-ice-soft/80 p-4 space-y-3 text-left">
        <div className="flex items-start gap-2.5">
          <Info className="w-4 h-4 text-teal shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-slate-700 leading-relaxed">
            <p className="font-heading font-bold text-navy">
              Poster Presentation Guidelines ({POSTER_SPEC.dimensionsLabel} &middot; {POSTER_SPEC.orientationLabel})
            </p>
            <p>{POSTER_SPEC.primaryInstruction}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] font-semibold text-slate-600">
            Template: {POSTER_SPEC.fileFormatLabel} &middot; {POSTER_SPEC.fileSizeLabel} &middot; Times New Roman
          </span>
          <a
            href={POSTER_SPEC.downloadUrl}
            download={POSTER_SPEC.templateFileName}
            className="btn-touch min-h-[40px] rounded-full bg-navy text-white hover:bg-navy-light px-4 py-2 text-xs font-heading font-bold whitespace-nowrap shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-gold shrink-0" />
            <span>Download Poster Template ({POSTER_SPEC.fileFormatLabel} &middot; {POSTER_SPEC.fileSizeLabel})</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <section className="bg-white rounded-3xl border border-ice-border shadow-card overflow-hidden">
      <div className="bg-navy text-white px-5 sm:px-7 py-4 sm:py-5 flex flex-wrap items-center justify-between gap-3 border-b-2 border-gold/50">
        <div className="flex items-center gap-2.5">
          <Printer className="w-5 h-5 text-gold shrink-0" />
          <div>
            <p className="text-[11px] font-heading font-bold uppercase tracking-[0.22em] text-gold-light">
              Poster Presentation Guidelines
            </p>
            <h3 className="text-lg sm:text-xl font-heading font-extrabold">
              Official GEOCON-2026 Poster Template
            </h3>
          </div>
        </div>
        <span className="rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-heading font-bold text-gold-light whitespace-nowrap">
          {POSTER_SPEC.dimensionsLabel} &middot; {POSTER_SPEC.orientationLabel}
        </span>
      </div>

      <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={variant === "full" ? "lg:col-span-8 space-y-4" : "lg:col-span-9 space-y-3"}>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed font-medium text-justify">
            {POSTER_SPEC.primaryInstruction}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-3.5 space-y-1">
              <div className="font-heading font-bold text-navy flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-teal shrink-0" />
                Dimensions &amp; Orientation
              </div>
              <p className="text-slate-700">
                {POSTER_SPEC.dimensionsLabel} &middot; {POSTER_SPEC.orientationLabel}
              </p>
            </div>
            <div className="rounded-2xl bg-ice-soft border border-ice-border p-3.5 space-y-1">
              <div className="font-heading font-bold text-navy flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-teal shrink-0" />
                Typography in Template
              </div>
              <p className="text-slate-700">{POSTER_SPEC.fontLabel}</p>
            </div>
          </div>

          {variant === "full" && (
            <div className="rounded-2xl bg-ice-soft/70 border border-ice-border p-4 space-y-2">
              <div className="text-xs font-heading font-bold uppercase tracking-wider text-teal flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                Required Template Elements
              </div>
              <ul className="space-y-1 text-xs text-slate-700 list-disc list-inside">
                {POSTER_SPEC.placeholders.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={POSTER_SPEC.downloadUrl}
              download={POSTER_SPEC.templateFileName}
              className="btn-touch rounded-full bg-gold-gradient text-navy px-6 py-3 text-xs sm:text-sm font-heading font-bold shadow-md hover:scale-[1.01] whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>
                Download Template ({POSTER_SPEC.fileFormatLabel} &middot; {POSTER_SPEC.fileSizeLabel})
              </span>
            </a>
          </div>
        </div>

        <div className={variant === "full" ? "lg:col-span-4 flex flex-col items-center" : "lg:col-span-3 flex flex-col items-center"}>
          <div className="w-full max-w-[200px] rounded-2xl border border-ice-border bg-ice-soft p-2.5 shadow-sm text-center space-y-2">
            <img
              src={POSTER_SPEC.previewImageUrl}
              alt="GEOCON-2026 Official Poster Template preview showing header logos, title, authors block, white content area, and footer institutional strip"
              className="w-full h-auto rounded-lg border border-slate-200 object-contain"
            />
            <p className="text-[11px] font-semibold text-slate-500">
              Template Preview (Portrait A0)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
