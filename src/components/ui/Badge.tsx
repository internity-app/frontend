import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "neutral" | "danger" | "warning";
}

export default function Badge({ children, variant = "neutral" }: BadgeProps) {
  const styles = {
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    neutral: "bg-zinc-50 text-zinc-700 border-zinc-200",
    danger: "bg-red-50 text-red-700 border-red-200",
    warning: "bg-amber-50 text-amber-700 border-amber-200",
  };

  return (
    <span className={`inline-flex items-center rounded border px-2.5 py-0.5 text-xs font-semibold ${styles[variant]}`}>
      {children}
    </span>
  );
}
