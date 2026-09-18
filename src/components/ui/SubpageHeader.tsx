"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import Button from "@/components/ui/Button";

interface SubpageHeaderProps {
  title: string;
  subtitle: string;
  backUrl?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  action?: React.ReactNode;
}

export default function SubpageHeader({ title, subtitle, backUrl, icon: Icon, action }: SubpageHeaderProps) {
  const router = useRouter();
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white border border-border p-5 rounded-sm shadow-sm gap-4">
      <div className="flex items-center gap-4">
        {backUrl && (
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push(backUrl)}
            title="Kembali"
          >
            <ArrowLeft size={16} />
          </Button>
        )}
        <div className="space-y-0.5">
          <h2 className="text-base md:text-xl font-bold text-navy tracking-tight flex items-center gap-2">
            <Icon size={20} className="text-primary" />
            {title}
          </h2>
          <p className="text-sm text-text-muted leading-normal">
            {subtitle}
          </p>
        </div>
      </div>
      {action && (
        <div className="shrink-0 self-start sm:self-auto">
          {action}
        </div>
      )}
    </div>
  );
}
