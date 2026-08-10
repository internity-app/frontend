"use client";

import React from "react";
import { LucideIcon } from "lucide-react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon | React.ComponentType<{ size?: number; className?: string }>;
  action?: React.ReactNode;
}

export default function PageHeader({ title, subtitle, icon: Icon, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="space-y-1">
        <h1 className="text-xl md:text-2xl font-bold text-navy tracking-tight flex items-center gap-2">
          {Icon && <Icon size={24} className="text-text-muted shrink-0" />}
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-text-muted leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
