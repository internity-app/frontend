import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "neutral" | "danger" | "warning" | "info";
  className?: string;
}

export default function Badge({ children, variant = "neutral", className = "" }: BadgeProps) {
  const styles = {
    success: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    neutral: "bg-slate-50 text-slate-500 border-slate-200",
    danger: "bg-red-600/10 text-red-600 border-red-600/20",
    warning: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    info: "bg-blue-700/10 text-blue-700 border-blue-700/20",
  };

  return (
    <span className={cn("inline-flex items-center rounded-sm border px-2.5 py-0.5 text-xs font-semibold", styles[variant], className)}>
      {children}
    </span>
  );
}
