"use client";

import React from "react";

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "className"> {
  label?: string;
}

export default function Checkbox({ label, id, ...props }: CheckboxProps) {
  return (
    <label htmlFor={id} className="flex items-center gap-2.5 cursor-pointer select-none">
      <input
        id={id}
        type="checkbox"
        className="h-4 w-4 rounded border-border text-navy focus:ring-navy cursor-pointer accent-navy"
        {...props}
      />
      {label && (
        <span className="text-sm font-medium text-text-muted">{label}</span>
      )}
    </label>
  );
}