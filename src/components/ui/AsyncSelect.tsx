"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, Loader2, ChevronDown, X } from "lucide-react";

export interface AsyncSelectOption {
  value: string | number;
  label: string;
  sublabel?: string;
  raw?: any;
}

interface AsyncSelectProps {
  label?: string;
  placeholder?: string;
  value: string | number;
  onChange: (value: string, selectedOption?: AsyncSelectOption) => void;
  fetchOptions: (search: string) => Promise<AsyncSelectOption[]>;
  disabled?: boolean;
  error?: string;
  initialLabel?: string;
  className?: string;
}

export default function AsyncSelect({
  label,
  placeholder = "Ketik untuk mencari...",
  value,
  onChange,
  fetchOptions,
  disabled = false,
  error,
  initialLabel,
  className = ""
}: AsyncSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [options, setOptions] = useState<AsyncSelectOption[]>([]);
  const [selectedLabel, setSelectedLabel] = useState<string>(initialLabel || "");
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync initial label if provided or if value is reset
  useEffect(() => {
    if (initialLabel) {
      setSelectedLabel(initialLabel);
    } else if (!value) {
      setSelectedLabel("");
    }
  }, [initialLabel, value]);

  // Fetch options with debounce
  useEffect(() => {
    if (!isOpen && !searchQuery) return;

    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const res = await fetchOptions(searchQuery);
        if (isMounted) {
          setOptions(res || []);
        }
      } catch (err) {
        console.error("Gagal mengambil data pilihan dropdown async:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery, isOpen, fetchOptions]);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (opt: AsyncSelectOption) => {
    setSelectedLabel(opt.label);
    onChange(String(opt.value), opt);
    setIsOpen(false);
    setSearchQuery("");
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedLabel("");
    onChange("", undefined);
    setSearchQuery("");
  };

  return (
    <div ref={containerRef} className={`space-y-1.5 w-full relative ${className}`}>
      {label && (
        <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
          {label}
        </label>
      )}

      {/* Select Box Input Trigger */}
      <div
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        className={`flex items-center justify-between w-full rounded-lg border bg-zinc-50 px-3.5 py-2 text-sm transition cursor-pointer ${
          error
            ? "border-red-500 bg-red-50/20"
            : isOpen
            ? "border-zinc-500 bg-white ring-1 ring-zinc-500"
            : "border-zinc-200 hover:border-zinc-300"
        } ${disabled ? "opacity-50 cursor-not-allowed bg-zinc-100" : ""}`}
      >
        <span className={`truncate ${selectedLabel ? "font-semibold text-zinc-900" : "text-zinc-400"}`}>
          {selectedLabel || placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          {selectedLabel && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 hover:bg-zinc-200 rounded-full text-zinc-400 hover:text-zinc-600 transition"
              title="Hapus pilihan"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown size={16} className={`text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Dropdown Options Popup */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-zinc-200 rounded-xl shadow-xl p-2 space-y-2 animate-in fade-in zoom-in-95 duration-150">
          {/* Search Bar Input inside Popup */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik untuk mencari..."
              className="w-full pl-9 pr-3 py-1.5 border border-zinc-200 rounded-lg text-sm bg-zinc-50 outline-none focus:border-zinc-500 focus:bg-white transition"
            />
            {isLoading && (
              <Loader2 size={16} className="absolute right-3 top-2.5 text-zinc-400 animate-spin" />
            )}
          </div>

          {/* Options List */}
          <div className="max-h-48 overflow-y-auto space-y-0.5 custom-scrollbar">
            {isLoading && options.length === 0 ? (
              <div className="py-6 text-center text-xs font-semibold text-zinc-400 flex items-center justify-center gap-2">
                <Loader2 size={14} className="animate-spin" />
                Mencari data (per_page: 10)...
              </div>
            ) : options.length === 0 ? (
              <div className="py-4 text-center text-xs font-semibold text-zinc-400">
                Tidak ada data ditemukan
              </div>
            ) : (
              options.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={opt.value}
                    onClick={() => handleSelect(opt)}
                    className={`px-3 py-2 rounded-lg text-sm transition cursor-pointer flex flex-col ${
                      isSelected
                        ? "bg-emerald-50 text-emerald-900 font-bold"
                        : "hover:bg-zinc-100 text-zinc-800"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {opt.sublabel && (
                      <span className="text-[11px] font-normal text-zinc-400">{opt.sublabel}</span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
