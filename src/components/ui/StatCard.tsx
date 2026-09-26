import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  scopeNote?: string;
  className?: string;
  variant?: "teal-internity" | "navy-internity" | "blue" | "amber" | "success";
}

const variantStyles = {
  "teal-internity": {
    iconBg: "bg-teal-internity/10 text-teal-internity",
    hover: "hover:shadow-md",
  },
  "navy-internity": {
    iconBg: "bg-navy-internity/10 text-navy-internity",
    hover: "hover:shadow-md",
  },
  blue: {
    iconBg: "bg-blue-700/10 text-blue-700",
    hover: "hover:shadow-md",
  },
  amber: {
    iconBg: "bg-amber-500/10 text-amber-500",
    hover: "hover:shadow-md",
  },
  success: {
    iconBg: "bg-emerald-500/10 text-emerald-500",
    hover: "hover:shadow-md",
  },
};

export default function StatCard({
  title,
  value,
  icon: Icon,
  scopeNote,
  className = "",
  variant = "teal-internity",
}: StatCardProps) {
  const v = variantStyles[variant] || variantStyles["teal-internity"];

  return (
    <div
      className={cn("relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 h-35 md:h-37.5 lg:h-40", v.hover, className)}
    >
      <div className="relative z-10 flex h-full items-center gap-4 md:gap-5 px-5 md:px-6">
        {Icon && (
          <div
            className={`flex h-15 w-15 md:h-18 md:w-18 shrink-0 items-center justify-center rounded-full ${v.iconBg}`}
          >
            <Icon className="h-7 w-7 md:h-8 md:w-8" strokeWidth={2.5} />
          </div>
        )}
        <div className="flex flex-col justify-center">
          <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-navy-internity/90">
            {title}
          </span>
          <div className="mt-0.5 md:mt-1 text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-navy-internity">
            {value}
          </div>
          {scopeNote && (
            <p className="mt-0.5 md:mt-1 text-xs md:text-sm font-medium text-slate-400">
              {scopeNote}
            </p>
          )}
        </div>
      </div>
      
      {/* Background SVG wave */}
      <Image
        src="/bg-stat-card.svg"
        alt=""
        width={200}
        height={100}
        className="absolute bottom-0 right-0 z-0 h-auto w-full opacity-90 pointer-events-none"
        unoptimized
      />
    </div>
  );
}

