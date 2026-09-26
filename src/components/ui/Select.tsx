import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: readonly SelectOption[] | SelectOption[];
}

export default function Select({
  label,
  error,
  id,
  className = "",
  options,
  ...props
}: SelectProps) {
  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium uppercase tracking-[0.03em] text-slate-500">
          {label}
        </label>
      )}
      <div className="relative w-full">
        <select
          id={id}
          className={cn(
            "block w-full h-10 rounded border border-slate-200 bg-white pl-3.5 pr-10 py-2 text-sm text-navy-internity outline-none appearance-none transition focus:border-blue-700 focus:ring-2 focus:ring-[rgba(12,73,201,0.15)] disabled:opacity-50 cursor-pointer",
            error && "border-red-600 focus:border-red-600",
            className
          )}
          {...props}
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-slate-500">
          <ChevronDown size={16} />
        </div>
      </div>
      {error && (
        <p className="text-xs text-red-600">{error}</p>
      )}
    </div>
  );
}
