import React from "react";
import {
  STATUS_FLOW_META,
  deriveRegistrationStage,
  type RegistrationStage,
} from "@/config/site";

export { deriveRegistrationStage, type RegistrationStage };

export function StatusBadge({ stage }: { stage: RegistrationStage }) {
  const cfg = STATUS_FLOW_META[stage] || STATUS_FLOW_META.NOT_SUBMITTED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-heading font-bold tracking-wide ${cfg.badgeClassName}`}
    >
      <span className={`h-2 w-2 rounded-full ${cfg.dotClassName}`} />
      {cfg.label}
    </span>
  );
}
