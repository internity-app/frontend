import React from "react";
import { Search } from "lucide-react";

interface SearchInputProps {
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export default function SearchInput({
  placeholder = "Cari...",
  value,
  onChange,
  disabled
}: SearchInputProps) {
  return (
    <div className="relative w-full">
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full h-10 rounded-[4px] border border-border bg-bg pl-9 pr-3 py-2 text-sm text-navy outline-none focus:border-blue focus:ring-2 focus:ring-[rgba(12,73,201,0.15)] transition disabled:opacity-60 cursor-text placeholder:text-text-muted/60"
      />
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={14} />
    </div>
  );
}
