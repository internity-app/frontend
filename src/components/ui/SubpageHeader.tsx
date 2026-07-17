"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

interface SubpageHeaderProps {
  title: string;
  subtitle: string;
  backUrl: string;
  icon: React.ComponentType<any>;
}

export default function SubpageHeader({ title, subtitle, backUrl, icon: Icon }: SubpageHeaderProps) {
  const router = useRouter();
  return (
    <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
      <button
        onClick={() => router.push(backUrl)}
        className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
        title="Kembali"
      >
        <ArrowLeft size={16} />
      </button>
      <div className="space-y-0.5">
        <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
          <Icon size={20} className="text-secondary" />
          {title}
        </h2>
        <p className="text-sm md:text-base text-zinc-500 leading-normal">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
