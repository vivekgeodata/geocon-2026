import React from "react";
import { MailWarning } from "lucide-react";
import { SITE_CONFIG } from "@/config/site";

export function SpamNotice({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl bg-amber-50/90 border border-amber-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed ${className}`}
    >
      <MailWarning className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
      <span>{SITE_CONFIG.spamNotice}</span>
    </div>
  );
}
