import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<any>;
}

export default function StatCard({ title, value, icon: Icon }: StatCardProps) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 flex items-center gap-3 shadow-sm">
      <div className="rounded-md bg-zinc-50 border border-zinc-100 p-3 text-zinc-900">
        <Icon size={24} />
      </div>
      <div>
        <span className="block text-zinc-500 text-sm font-semibold uppercase tracking-wider">{title}</span>
        <span className="block text-xl md:text-2xl font-extrabold text-zinc-950">{value}</span>
      </div>
    </div>
  );
}
