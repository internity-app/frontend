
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
        className="w-full h-10 rounded border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm text-navy-internity outline-none focus:border-blue-700 focus:ring-2 focus:ring-[rgba(12,73,201,0.15)] transition disabled:opacity-60 cursor-text placeholder:text-slate-500/60"
      />
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={14} />
    </div>
  );
}

