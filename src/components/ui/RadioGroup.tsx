"use client";


interface RadioOption {
  value: string;
  label: string;
}

interface RadioGroupProps {
  name: string;
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export default function RadioGroup({ name, options, value, onChange, label }: RadioGroupProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</span>
      )}
      <div className="flex flex-wrap gap-4">
        {options.map((opt) => (
          <label
            key={opt.value}
            className="flex items-center gap-2 cursor-pointer select-none"
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
              className="h-4 w-4 text-teal-internity focus:ring-teal-internity cursor-pointer accent-navy-internity"
            />
            <span className="text-sm font-medium text-slate-500">{opt.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}