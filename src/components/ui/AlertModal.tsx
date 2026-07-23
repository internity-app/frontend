"use client";

import React, { useEffect, useState, useRef } from "react";
import Button from "@/components/ui/Button";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type?: "success" | "error" | "warning" | "info";
  showCancel?: boolean;
  cancelText?: string;
  confirmText?: string;
  onConfirm?: () => void;
  isLoading?: boolean;
  isSubmitting?: boolean;
}

export default function AlertModal({
  isOpen,
  onClose,
  title,
  message,
  type = "info",
  showCancel = false,
  cancelText = "Batal",
  confirmText = "OK",
  onConfirm,
  isLoading = false,
  isSubmitting = false,
}: AlertModalProps) {
  const [animate, setAnimate] = useState(false);
  const busy = isLoading || isSubmitting;
  const isConfirmingRef = useRef(false);

  // Reset ref when modal opens/closes
  useEffect(() => {
    if (!isOpen) {
      isConfirmingRef.current = false;
    }
  }, [isOpen]);

  const handleConfirm = () => {
    if (busy || isConfirmingRef.current) return;
    isConfirmingRef.current = true;

    try {
      if (onConfirm) {
        onConfirm();
      }
    } finally {
      onClose();
    }
  };

  // Synchronize animation state with isOpen
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      const timer = setTimeout(() => setAnimate(true), 10);
      return () => clearTimeout(timer);
    } else {
      document.body.style.overflow = "unset";
      setAnimate(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const iconConfig = {
    success: {
      colorClass: "text-emerald-600 bg-emerald-50 border-emerald-100",
      icon: <CheckCircle2 size={36} strokeWidth={1.5} />,
    },
    error: {
      colorClass: "text-red-600 bg-red-50 border-red-100",
      icon: <AlertCircle size={36} strokeWidth={1.5} />,
    },
    warning: {
      colorClass: "text-amber-600 bg-amber-50 border-amber-100",
      icon: <AlertTriangle size={36} strokeWidth={1.5} />,
    },
    info: {
      colorClass: "text-zinc-700 bg-zinc-50 border-zinc-100",
      icon: <Info size={36} strokeWidth={1.5} />,
    },
  };

  const { colorClass, icon } = iconConfig[type];

  return (
    <div className="fixed top-0 left-0 right-0 bottom-0 w-100% h-screen min-h-screen z-9999 flex items-center justify-center p-4">
      {/* Backdrop overlay with smooth fade-in */}
      <div 
        onClick={onClose}
        className={`absolute top-0 left-0 right-0 bottom-0 w-screen h-screen bg-zinc-950/40 backdrop-blur-sm transition-opacity duration-300 ${
          animate ? "opacity-100" : "opacity-0"
        }`}
      ></div>

      {/* SweetAlert-like Dialog Card with scale and slide-up transitions */}
      <div 
        className={`relative z-10 w-full max-w-sm overflow-hidden rounded-lg border border-zinc-200 bg-white p-6 shadow-2xl transition-all duration-300 transform text-center ${
          animate 
            ? "scale-100 opacity-100 translate-y-0" 
            : "scale-95 opacity-0 translate-y-4"
        }`}
      >
        
        {/* Type Icon */}
        <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full border ${colorClass}`}>
          {icon}
        </div>

        {/* Title & Message */}
        <h3 className="mt-4 text-lg md:text-xl font-bold text-zinc-950 tracking-tight">
          {title}
        </h3>
        <p className="mt-2 text-xs md:text-sm text-zinc-500 leading-relaxed px-2">
          {message}
        </p>

        {/* Action Buttons */}
        <div className="mt-6 flex justify-center gap-2">
          {showCancel && (
            <Button 
              variant="outline" 
              onClick={() => !busy && onClose()} 
              disabled={busy}
              className="flex-1 px-5 py-2.5 text-xs md:text-sm font-bold"
            >
              {cancelText}
            </Button>
          )}
          <Button 
            variant="solid" 
            onClick={handleConfirm} 
            disabled={busy}
            isLoading={busy}
            className="flex-1 px-5 py-2.5 text-xs md:text-sm font-bold"
          >
            {confirmText}
          </Button>
        </div>

      </div>
    </div>
  );
}
