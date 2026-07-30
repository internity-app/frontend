import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<any>;
  scopeNote?: string;
}

export default function StatCard({ title, value, icon: Icon, scopeNote }: StatCardProps) {
  return (
    <div className="rounded-[8px] border border-border bg-white p-5 shadow-sm transition duration-200 hover:shadow-md">
      <div className="flex items-center gap-4">
        <div className="rounded-[4px] bg-primary/10 p-3 text-primary">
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
