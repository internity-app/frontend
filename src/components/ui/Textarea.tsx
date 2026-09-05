import React from "react";

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export default function Textarea({
  label,
  error,
  id,
  className = "",
  ...props
}: TextareaProps) {
  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={`block w-full rounded-sm border border-border bg-bg px-3.5 py-2 text-sm text-navy outline-none transition placeholder:text-text-muted focus:border-text-muted focus:bg-white disabled:opacity-50 ${
          error ? "border-danger focus:border-danger" : ""
        } ${className}`}
        {...props}
      />
      {error && (
        <p className="text-xs text-danger">{error}</p>
      )}
    </div>
  );
}