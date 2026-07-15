"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Info, AlertCircle, X } from "lucide-react";

interface ToastProps {
  isOpen: boolean;
  title: string;
  message: string;
  type?: "success" | "info" | "error";
  onClose: () => void;
  duration?: number;
}

export default function Toast({
  isOpen,
  title,
  message,
  type = "success",
  onClose,
  duration = 2000,
}: ToastProps) {
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setAnimate(true), 50);
      
      const closeTimer = setTimeout(() => {
        setAnimate(false);
        setTimeout(onClose, 300);
      }, duration);

      return () => {
        clearTimeout(timer);
        clearTimeout(closeTimer);
      };
    } else {
      setAnimate(false);
    }
  }, [isOpen, duration, onClose]);

  if (!isOpen) return null;

  // Icon and Style mapping
  const styles = {
    success: {
      borderClass: "border-emerald-100",
      bgIconClass: "bg-emerald-50 text-emerald-600 border-emerald-100",
      icon: <CheckCircle2 size={18} strokeWidth={2} />,
    },
    info: {
      borderClass: "border-zinc-200",
      bgIconClass: "bg-zinc-50 text-zinc-600 border-zinc-200",
      icon: <Info size={18} strokeWidth={2} />,
    },
    error: {
      borderClass: "border-red-100",
      bgIconClass: "bg-red-50 text-red-600 border-red-100",
      icon: <AlertCircle size={18} strokeWidth={2} />,
    },
  };

  const currentStyle = styles[type];

  return (
    <div
      className={`fixed top-4 right-4 left-4 sm:left-auto sm:top-6 sm:right-6 z-[9999] flex w-auto sm:w-full sm:max-w-sm items-center gap-3.5 rounded-lg border bg-white p-4 shadow-2xl transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) transform ${
        currentStyle.borderClass
      } ${
        animate 
          ? "translate-x-0 opacity-100" 
          : "translate-x-full sm:translate-x-full opacity-0"
      }`}
    >
      {/* Icon */}
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${currentStyle.bgIconClass}`}>
        {currentStyle.icon}
      </div>

      {/* Message Text */}
      <div className="flex-1 space-y-0.5">
        <p className="text-sm md:text-base font-bold text-zinc-900">{title}</p>
        <p className="text-xs md:text-sm text-zinc-500 leading-normal">{message}</p>
      </div>

      {/* Close Button */}
      <button 
        onClick={() => {
          setAnimate(false);
          setTimeout(onClose, 300);
        }}
        className="rounded p-1 text-zinc-400 hover:bg-zinc-50 hover:text-zinc-600 transition"
      >
        <X size={14} />
      </button>
    </div>
  );
}
