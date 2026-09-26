"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Search, Loader2, ChevronDown, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AsyncSelectOption<T = unknown> {
  value: string | number;
  label: string;
  sublabel?: string;
  raw?: T;
}

interface AsyncSelectProps<T = unknown> {
  label?: string;
  placeholder?: string;
  value: string | number;
  onChange: (value: string, selectedOption?: AsyncSelectOption<T>) => void;
  fetchOptions: (params: { search: string; per_page?: number }) => Promise<AsyncSelectOption<T>[]>;
  disabled?: boolean;
  error?: string;
  initialLabel?: string;
  className?: string;
  filterLocal?: boolean;
}

export default function AsyncSelect<T = unknown>({
  label,
  placeholder = "Ketik untuk mencari...",
  value,
  onChange,
  fetchOptions,
  disabled = false,
  error,
  initialLabel,
  className = "",
  filterLocal = false,
}: AsyncSelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [options, setOptions] = useState<AsyncSelectOption<T>[]>([]);
  const [selectedLabel, setSelectedLabel] = useState<string>(initialLabel ?? "");
  const [isLoading, setIsLoading] = useState(false);
  const [dropUp, setDropUp] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const init = async () => {
      if (initialLabel) {
        setSelectedLabel(initialLabel);
      } else if (!value) {
        setSelectedLabel("");
      }
    };
    init();
  }, [initialLabel, value]);

  const checkPosition = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      if (spaceBelow < 260 && rect.top > 260) {
        setDropUp(true);
      } else {
        setDropUp(false);
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkPosition();
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen && !searchQuery) return;

    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        setFetchError(null);
        const res = await fetchOptions({ search: searchQuery.trim(), per_page: 20 });
        if (isMounted) {
          setOptions(res || []);
        }
      } catch (err) {
        console.error("Gagal mengambil data pilihan dropdown async:", err);
        if (isMounted) {
          const errMsg =
            (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
            (err as Error)?.message ||
            "Gagal memuat opsi pilihan.";
          setFetchError(errMsg);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery, isOpen, fetchOptions]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayedOptions = useMemo(() => {
    if (!filterLocal) return options;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const labelMatch = opt.label.toLowerCase().includes(q);
      const sublabelMatch = opt.sublabel ? opt.sublabel.toLowerCase().includes(q) : false;
      const valueMatch = String(opt.value).toLowerCase().includes(q);
      return labelMatch || sublabelMatch || valueMatch;
    });
  }, [options, searchQuery, filterLocal]);

  const handleSelect = (opt: AsyncSelectOption<T>) => {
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
    <div ref={containerRef} className={cn("space-y-1.5 w-full relative", className)}>
      {label && (
        <label className="block text-xs font-medium uppercase tracking-[0.03em] text-slate-500">
          {label}
        </label>
      )}

      <div
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`flex items-center justify-between w-full h-10 rounded border px-3.5 text-sm transition cursor-pointer bg-white ${
          error
            ? "border-red-600 focus:ring-2 focus:ring-red-600/20"
            : isOpen
            ? "border-teal-internity ring-2 ring-[rgba(15,131,137,0.15)] shadow-xs"
            : "border-slate-200 hover:border-slate-200 shadow-2xs"
        } ${disabled ? "opacity-50 cursor-not-allowed bg-slate-50" : ""}`}
      >
        <span className={`truncate ${selectedLabel ? "font-bold text-navy-internity" : "text-slate-500"}`}>
          {selectedLabel || placeholder}
        </span>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          {selectedLabel && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 hover:bg-slate-50 rounded-full text-slate-500 hover:text-slate-500 transition"
              title="Hapus pilihan"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown size={16} className={`text-slate-500 transition-transform duration-200 ${isOpen ? "rotate-180 text-teal-internity" : ""}`} />
        </div>
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {isOpen && (
        <div
          className={`absolute left-0 right-0 z-100 bg-white border border-slate-200 rounded-lg shadow-2xl p-2 space-y-2 animate-in fade-in-50 zoom-in-95 duration-100 ${
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-teal-internity" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIS, atau kelas..."
              className="w-full pl-9 pr-8 py-2 border border-slate-200 rounded-md text-sm text-navy-internity placeholder:text-slate-500 bg-slate-50/50 outline-none focus:border-teal-internity focus:bg-white focus:ring-2 focus:ring-[rgba(15,131,137,0.12)] transition font-normal"
            />
            {isLoading ? (
              <Loader2 size={16} className="absolute right-3 top-2.5 text-teal-internity animate-spin" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-500"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1 custom-scrollbar pr-0.5">
            {fetchError ? (
              <div className="py-4 px-3 text-center text-xs font-medium text-red-600 bg-red-600/5 rounded-md">
                Gagal memuat opsi: {fetchError}
              </div>
            ) : isLoading && displayedOptions.length === 0 ? (
              <div className="py-6 text-center text-xs font-medium text-slate-500 flex items-center justify-center gap-2">
                <Loader2 size={14} className="animate-spin text-teal-internity" />
                Mencari data yang sesuai...
              </div>
            ) : displayedOptions.length === 0 ? (
              <div className="py-5 text-center text-xs font-medium text-slate-500">
                Tidak ada data aktif yang cocok dengan &quot;{searchQuery}&quot;
              </div>
            ) : (
              displayedOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <div
                    key={opt.value}
                    onClick={() => handleSelect(opt)}
                    className={`px-3 py-2.5 rounded-md text-sm transition cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? "bg-teal-internity/10 border-l-4 border-teal-internity text-navy-internity font-bold shadow-2xs"
                        : "hover:bg-teal-internity/5 text-navy-internity hover:text-navy-internity"
                    }`}
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="leading-snug font-semibold text-navy-internity truncate">{opt.label}</span>
                      {opt.sublabel && (
                        <span className="text-xs text-slate-500 font-mono font-normal mt-0.5 truncate">{opt.sublabel}</span>
                      )}
                    </div>
                    {isSelected && (
                      <Check size={16} className="text-teal-internity shrink-0 ml-2" />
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

