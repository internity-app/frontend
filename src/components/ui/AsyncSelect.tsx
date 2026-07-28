"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Search, Loader2, ChevronDown, X, Check } from "lucide-react";

export interface AsyncSelectOption {
  value: string | number;
  label: string;
  sublabel?: string;
  raw?: Record<string, unknown>;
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
  const [selectedLabel, setSelectedLabel] = useState<string>(initialLabel ?? "");
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sync initial label if provided or if value is reset
  useEffect(() => {
    if (initialLabel) {
      setSelectedLabel(initialLabel);
    } else if (!value) {
      setSelectedLabel("");
    }
  }, [initialLabel, value]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Fetch options with debounce
  useEffect(() => {
    if (!isOpen && !searchQuery) return;

    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const res = await fetchOptions(searchQuery.trim());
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

  // Filter options locally using case-insensitive substring matching (%search%)
  const filteredOptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const labelMatch = opt.label.toLowerCase().includes(q);
      const sublabelMatch = opt.sublabel ? opt.sublabel.toLowerCase().includes(q) : false;
      const valueMatch = String(opt.value).toLowerCase().includes(q);
      return labelMatch || sublabelMatch || valueMatch;
    });
  }, [options, searchQuery]);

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
        <label className="block text-sm font-medium text-zinc-700">
          {label}
        </label>
      )}

      {/* Select Box Input Trigger */}
      <div
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`flex items-center justify-between w-full rounded-md border px-3.5 py-2 text-base md:text-sm transition cursor-pointer bg-white ${
          error
            ? "border-red-500 bg-red-50/20"
            : isOpen
            ? "border-zinc-950 ring-2 ring-zinc-950/10 shadow-sm"
            : "border-zinc-200 hover:border-zinc-300 shadow-xs"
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
              className="p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition"
              title="Hapus pilihan"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown size={16} className={`text-zinc-400 transition-transform duration-200 ${isOpen ? "rotate-180 text-zinc-700" : ""}`} />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {/* Dropdown Options Popup */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-zinc-200 rounded-lg shadow-xl p-2 space-y-2 animate-in fade-in-50 zoom-in-95 duration-100">
          {/* Search Bar Input inside Popup */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ketik kata kunci untuk mencari..."
              className="w-full pl-9 pr-8 py-2 border border-zinc-200 rounded-md text-sm text-zinc-950 placeholder:text-zinc-400 bg-white outline-none focus:border-zinc-950 focus:ring-1 focus:ring-zinc-950 transition font-normal"
            />
            {isLoading ? (
              <Loader2 size={16} className="absolute right-3 top-2.5 text-zinc-400 animate-spin" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-600"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto space-y-0.5 custom-scrollbar">
            {isLoading && filteredOptions.length === 0 ? (
              <div className="py-6 text-center text-xs font-medium text-zinc-400 flex items-center justify-center gap-2">
                <Loader2 size={14} className="animate-spin text-zinc-500" />
                Mencari data...
              </div>
            ) : filteredOptions.length === 0 ? (
              <div className="py-5 text-center text-xs font-medium text-zinc-400">
                Tidak ada data yang cocok dengan &quot;{searchQuery}&quot;
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={opt.value}
                    onClick={() => handleSelect(opt)}
                    className={`px-3 py-2 rounded-md text-sm transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? "bg-zinc-100 text-zinc-950 font-bold"
                        : "hover:bg-zinc-50 text-zinc-800"
                    }`}
                  >
                    <div className="flex flex-col">
                      <span className="leading-snug">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="text-xs text-zinc-500 font-normal mt-0.5">{opt.sublabel}</span>
                      )}
                    </div>
                    {isSelected && (
                      <Check size={16} className="text-zinc-900 shrink-0 ml-2" />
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
