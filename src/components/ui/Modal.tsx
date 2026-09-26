"use client";

import { createPortal } from "react-dom";
import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl";
  closeOnClickOutside?: boolean;
  isSubmitting?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
};

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = "lg",
  closeOnClickOutside = true,
  isSubmitting = false,
  className = "",
}: ModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTimeout(() => setMounted(true), 0);
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  if (!isOpen || !mounted) return null;

  const handleBackdropClick = () => {
    if (closeOnClickOutside && !isSubmitting) {
      onClose();
    }
  };

  return createPortal(
    <div className="fixed inset-0 w-screen h-screen min-h-screen z-999 flex items-center justify-center p-4 bg-navy-internity/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        onClick={handleBackdropClick}
        className="absolute inset-0 w-full h-full cursor-pointer"
      ></div>

      <div className={cn("relative z-10 w-full max-h-[95vh] flex flex-col overflow-hidden rounded-sm border border-slate-200 bg-white shadow-lg transition-all animate-in zoom-in-95 duration-200", sizeClasses[size], className)}>
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 p-6 pb-4">
          <h3 className="text-lg md:text-xl font-bold text-navy-internity tracking-tight">{title}</h3>
          <button 
            onClick={() => !isSubmitting && onClose()}
            disabled={isSubmitting}
            className="rounded-sm p-1.5 text-slate-500 hover:bg-slate-50 hover:text-navy-internity transition cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-6 pt-4">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

