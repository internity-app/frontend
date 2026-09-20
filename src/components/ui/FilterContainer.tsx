"use client";

import React from "react";
import Button from "./Button";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface FilterContainerProps {
  children: React.ReactNode;
  hasActiveFilters: boolean;
  onReset: () => void;
  className?: string;
  /* Optional custom class for the reset button container row */
  footerClassName?: string;
}

export default function FilterContainer({
  children,
  hasActiveFilters,
  onReset,
  className,
  footerClassName,
}: FilterContainerProps) {
  return (
    <div className={cn("rounded-lg border border-slate-200 bg-white p-4 shadow-xs space-y-3 flex flex-col", className)}>
      <div className="w-full flex flex-col gap-3">
        {children}
      </div>
      
      {hasActiveFilters && (
        <div className={cn("flex justify-end w-full pt-1 animate-in fade-in duration-200", footerClassName)}>
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
            className="text-xs flex items-center gap-1.5 text-slate-500 hover:text-navy-internity cursor-pointer shrink-0"
            title="Reset semua filter"
            type="button"
          >
            <RotateCcw size={13} />
            Reset Filter
          </Button>
        </div>
      )}
    </div>
  );
}

