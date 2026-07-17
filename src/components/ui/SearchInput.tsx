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
        className="w-full rounded-md border border-zinc-200 bg-white pl-9 pr-3 py-1.5 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition disabled:opacity-60 cursor-text"
      />
      <Search className="absolute left-3 top-2.5 text-zinc-400" size={12} />
    </div>
  );
}
