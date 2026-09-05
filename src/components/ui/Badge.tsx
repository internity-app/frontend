import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "neutral" | "danger" | "warning" | "info";
  className?: string;
}

export default function Badge({ children, variant = "neutral", className = "" }: BadgeProps) {
  const styles = {
    success: "bg-success/10 text-success border-success/20",
    neutral: "bg-bg text-text-muted border-border",
    danger: "bg-danger/10 text-danger border-danger/20",
    warning: "bg-warning/10 text-warning border-warning/20",
    info: "bg-info/10 text-info border-info/20",
  };

  return (
    <span className={`inline-flex items-center rounded-sm border px-2.5 py-0.5 text-xs font-semibold ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
}
