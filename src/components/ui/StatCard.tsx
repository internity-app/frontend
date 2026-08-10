import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  scopeNote?: string;
}

export default function StatCard({ title, value, icon: Icon, scopeNote }: StatCardProps) {
  return (
    <div className="rounded-lg border border-border bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 group">
      <div className="flex items-center gap-4">
        <div className="rounded bg-teal/10 p-3 text-teal transition-transform duration-300 group-hover:scale-110">
          <Icon size={22} />
        </div>
        <div className="space-y-1">
          <span className="block text-xs font-medium text-text-muted uppercase tracking-[0.03em]">{title}</span>
          <span className="block text-2xl font-mono font-medium text-navy">{value}</span>
          {scopeNote && (
            <span className="block text-xs text-text-muted">{scopeNote}</span>
          )}
        </div>
      </div>
    </div>
  );
}
