"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "2xl";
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
  // Prevent body scroll when modal is open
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

  if (!isOpen) return null;

  const handleBackdropClick = () => {
    if (closeOnClickOutside && !isSubmitting) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 w-screen h-screen min-h-screen z-[999] flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Backdrop overlay */}
      <div 
        onClick={handleBackdropClick}
        className="absolute inset-0 w-full h-full cursor-pointer"
      ></div>

      {/* Modal Dialog Card */}
      <div className={`relative z-10 w-full overflow-hidden rounded-lg border border-zinc-200 bg-white p-6 shadow-2xl transition-all animate-in zoom-in-95 duration-200 ${sizeClasses[size]} ${className}`}>
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <h3 className="text-lg md:text-xl font-bold text-zinc-950 tracking-tight">{title}</h3>
          <button 
            onClick={() => !isSubmitting && onClose()}
            disabled={isSubmitting}
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="mt-4">
          {children}
        </div>
      </div>
    </div>
  );
}
