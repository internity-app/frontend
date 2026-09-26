import React from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "teal-internity" | "navy-internity" | "outline" | "ghost" | "danger" | "gradient";
  size?: "sm" | "md" | "lg" | "icon" | "icon-sm";
  isLoading?: boolean;
}

export default function Button({
  children,
  variant = "teal-internity",
  size = "md",
  isLoading = false,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const baseStyles = "inline-flex items-center justify-center font-semibold transition duration-200 outline-none focus:ring-2 focus:ring-[rgba(12,73,201,0.3)] focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
  
  const variants = {
    "teal-internity": "bg-teal-internity text-white hover:bg-teal-hover-internity hover:shadow-sm",
    "navy-internity": "bg-navy-internity text-white hover:bg-navy-hover-internity hover:shadow-sm",
    outline: "border border-slate-200 bg-white text-navy-internity hover:bg-slate-50",
    ghost: "text-slate-500 hover:bg-slate-50 hover:text-navy-internity",
    danger: "bg-red-600 text-white hover:opacity-90",
    gradient: "bg-gradient-to-r from-[#06182B] to-[#145191] text-white hover:opacity-90 shadow-sm border border-transparent",
  };

  const sizes = {
    sm: "h-8 px-3 py-1.5 text-xs rounded-full",
    md: "h-10 px-6 py-2.5 text-sm rounded-full",
    lg: "h-11 px-9 py-3.5 text-base rounded-full",
    icon: "h-10 w-10 p-2 text-sm rounded-md",
    "icon-sm": "h-8 w-8 p-1.5 text-xs rounded-md",
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      ) : null}
      {children}
    </button>
  );
}
