import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "cyan" | "emerald" | "amber" | "rose" | "slate";
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<BadgeProps["variant"]>, string> = {
  cyan: "border-cyan-400/35 bg-cyan-500/10 text-cyan-300",
  emerald: "border-emerald-400/35 bg-emerald-500/10 text-emerald-300",
  amber: "border-amber-400/35 bg-amber-500/10 text-amber-300",
  rose: "border-rose-400/35 bg-rose-500/10 text-rose-300",
  slate: "border-white/15 bg-white/5 text-slate-300",
};

export function Badge({
  children,
  variant = "cyan",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
