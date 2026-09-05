import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  scopeNote?: string;
  className?: string;
  variant?: "primary" | "navy" | "blue" | "amber" | "success";
}

const variantStyles = {
  primary: {
    iconBg: "bg-primary/10 text-primary border-primary/20",
    hover: "hover:border-primary/40",
  },
  navy: {
    iconBg: "bg-navy/10 text-navy border-navy/20",
    hover: "hover:border-navy/40",
  },
  blue: {
    iconBg: "bg-blue/10 text-blue border-blue/20",
    hover: "hover:border-blue/40",
  },
  amber: {
    iconBg: "bg-amber/10 text-amber border-amber/20",
    hover: "hover:border-amber/40",
  },
  success: {
    iconBg: "bg-success/10 text-success border-success/20",
    hover: "hover:border-success/40",
  },
};

export default function StatCard({
  title,
  value,
  icon: Icon,
  scopeNote,
  className = "",
  variant = "primary",
}: StatCardProps) {
  const v = variantStyles[variant] || variantStyles.primary;

  return (
    <div
      className={`rounded-sm border border-border bg-white p-5 shadow-xs transition-all duration-200 ${v.hover} ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-muted truncate">
          {title}
        </span>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border ${v.iconBg}`}
          >
            <Icon size={17} />
          </div>
        )}
      </div>
      <div className="mt-2.5">
        <div className="text-2xl sm:text-3xl font-bold tracking-tight text-navy font-mono">
          {value}
        </div>
        {scopeNote && (
          <p className="mt-1.5 text-xs text-text-muted line-clamp-1">
            {scopeNote}
          </p>
        )}
      </div>
    </div>
  );
}
