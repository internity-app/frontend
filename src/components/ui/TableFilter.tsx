"use client";

import React from "react";
import { Search, RotateCcw } from "lucide-react";

export interface FilterField {
  type: "search" | "date" | "select";
  key: string;
  label: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
}

interface TableFilterProps {
  filters: Record<string, string>;
  onFilterChange: (key: string, value: string) => void;
  onReset: () => void;
  fields: FilterField[];
}

export default function TableFilter({ filters, onFilterChange, onReset, fields }: TableFilterProps) {
  const hasActiveFilters = Object.values(filters).some((v) => v !== "");

  return (
    <div className="rounded-lg border border-border bg-white shadow-sm p-4">
      <div className="flex flex-wrap items-end gap-3">
        {fields.map((field) => {
          if (field.type === "search") {
            return (
              <div key={field.key} className="flex-1 min-w-[200px] space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-wide text-text-muted">
                  {field.label}
                </label>
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input
                    type="text"
                    value={filters[field.key] || ""}
                    onChange={(e) => onFilterChange(field.key, e.target.value)}
                    placeholder={field.placeholder || "Cari..."}
                    className="block w-full h-10 rounded border border-border bg-white pl-9 pr-3 py-2 text-sm text-navy outline-none transition focus:border-blue focus:ring-2 focus:ring-[rgba(12,73,201,0.15)]"
                  />
                </div>
              </div>
            );
          }

          if (field.type === "date") {
            return (
              <div key={field.key} className="min-w-[160px] space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-wide text-text-muted">
                  {field.label}
                </label>
                <input
                  type="date"
                  value={filters[field.key] || ""}
                  onChange={(e) => onFilterChange(field.key, e.target.value)}
                  className="block w-full h-10 rounded border border-border bg-white px-3 py-2 text-sm text-navy outline-none transition focus:border-blue focus:ring-2 focus:ring-[rgba(12,73,201,0.15)] cursor-pointer"
                />
              </div>
            );
          }

          if (field.type === "select") {
            return (
              <div key={field.key} className="min-w-[160px] space-y-1.5">
                <label className="block text-xs font-medium uppercase tracking-wide text-text-muted">
                  {field.label}
                </label>
                <div className="relative w-full">
                  <select
                    value={filters[field.key] || ""}
                    onChange={(e) => onFilterChange(field.key, e.target.value)}
                    className="block w-full h-10 rounded border border-border bg-white pl-3.5 pr-10 py-2 text-sm text-navy outline-none appearance-none transition focus:border-blue focus:ring-2 focus:ring-[rgba(12,73,201,0.15)] cursor-pointer"
                  >
                    <option value="">{field.placeholder || "Semua"}</option>
                    {field.options?.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3.5 pointer-events-none text-text-muted">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </div>
              </div>
            );
          }

          return null;
        })}

        {/* Reset Button */}
        {hasActiveFilters && (
          <button
            onClick={onReset}
            className="h-10 px-3.5 flex items-center gap-1.5 rounded border border-border bg-white text-sm font-medium text-text-muted hover:bg-bg hover:text-navy transition cursor-pointer"
            title="Reset semua filter"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
