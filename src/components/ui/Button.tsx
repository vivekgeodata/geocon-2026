import React from "react";

export type ButtonVariant = "gold" | "navy" | "outline" | "danger" | "emerald" | "ghost";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  gold: "bg-gold text-navy hover:bg-gold-light shadow-sm",
  navy: "bg-navy text-white hover:bg-navy-light shadow-sm",
  outline: "border border-navy/20 text-navy hover:bg-ice",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  emerald: "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm",
  ghost: "text-navy hover:bg-ice",
};

export function buttonClasses(
  variant: ButtonVariant = "navy",
  extra = ""
): string {
  return `inline-flex items-center justify-center gap-2 whitespace-nowrap min-h-[44px] rounded-full px-4 sm:px-6 py-2.5 text-sm font-heading font-bold transition disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${extra}`.trim();
}

export function Button({
  variant = "navy",
  className = "",
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
}) {
  return (
    <button {...props} className={buttonClasses(variant, className)}>
      {children}
    </button>
  );
}
