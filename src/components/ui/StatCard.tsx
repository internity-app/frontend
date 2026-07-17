import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<any>;
  scopeNote?: string;
}

export default function StatCard({ title, value, icon: Icon, scopeNote }: StatCardProps) {
  return (
    <div className="rounded-lg border border-zinc-200 border-l-4 border-l-primary bg-white p-4 flex items-center gap-4 shadow-sm transition duration-200 hover:shadow-md">
      <div className="rounded-lg bg-secondary/10 border border-secondary/20 p-3 text-secondary">
        <Icon size={24} />
      </div>
      <div>
        <span className="block text-zinc-500 text-xs md:text-sm font-bold uppercase tracking-wider">{title}</span>
        <span className="block text-lg md:text-xl font-extrabold text-zinc-950">{value}</span>
        {scopeNote && (
          <span className="inline-block mt-1 text-[10px] font-bold text-secondary bg-secondary/15 px-2 py-0.5 rounded-full uppercase tracking-wider border border-secondary/20">
            {scopeNote}
          </span>
        )}
      </div>
    </div>
  );
}
