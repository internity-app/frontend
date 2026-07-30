import React from "react";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "neutral" | "danger" | "warning" | "info";
}

export default function Badge({ children, variant = "neutral" }: BadgeProps) {
  const styles = {
    success: "bg-[#E7F7EF] text-[#1FA971] border-[#1FA971]/20",
    neutral: "bg-bg text-text-muted border-border",
    danger: "bg-[#FBEAEA] text-danger border-danger/20",
    warning: "bg-[#FBF2E0] text-warning border-warning/20",
    info: "bg-[#E6F0FB] text-blue border-blue/20",
  };

  return (
    <span className={`inline-flex items-center rounded-[4px] border px-2.5 py-0.5 text-xs font-semibold ${styles[variant]}`}>
      {children}
    </span>
  );
}
