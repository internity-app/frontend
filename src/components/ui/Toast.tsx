"use client";

import { useEffect, useState, useRef } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { ToastType } from "@/lib/toast";

export interface ToastProps {
  id?: string;
  isOpen: boolean;
  title: string;
  message: string;
  type?: ToastType;
  onClose: () => void;
  duration?: number;
  isStandalone?: boolean;
}

export default function Toast({
  isOpen,
  title,
  message,
  type = "success",
  onClose,
  duration = 3500,
  isStandalone = true,
}: ToastProps) {
  const [animate, setAnimate] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const touchStartXRef = useRef<number>(0);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setAnimate(true), 20);
      return () => clearTimeout(timer);
    } else {
      const init = async () => {
        setAnimate(false);
      };
      init();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isHovered || isDragging) return;

    const timer = setTimeout(() => {
      setAnimate(false);
      setTimeout(onClose, 300);
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [isOpen, isHovered, isDragging, duration, onClose]);

  const handleDragStart = (clientX: number) => {
    setIsDragging(true);
    touchStartXRef.current = clientX;
  };

  const handleDragMove = (clientX: number) => {
    if (!isDragging) return;
    const diff = clientX - touchStartXRef.current;
    setDragOffsetX(diff);
  };

  const handleDragEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);

    if (Math.abs(dragOffsetX) > 75) {
      setDragOffsetX(dragOffsetX > 0 ? 320 : -320);
      setAnimate(false);
      setTimeout(onClose, 200);
    } else {
      setDragOffsetX(0);
    }
  };

  if (!isOpen) return null;

  const styles = {
    success: {
      border: "border-teal-internity/30 shadow-teal-internity/5",
      accent: "bg-teal-internity",
      bgIcon: "bg-slate-50 text-teal-internity border-teal-internity/20",
      progress: "bg-teal-internity",
      icon: <CheckCircle2 size={18} strokeWidth={2.2} />,
    },
    error: {
      border: "border-red-600/30 shadow-red-600/5",
      accent: "bg-red-600",
      bgIcon: "bg-slate-50 text-red-600 border-red-600/20",
      progress: "bg-red-600",
      icon: <XCircle size={18} strokeWidth={2.2} />,
    },
    warning: {
      border: "border-amber-500/30 shadow-amber-500/5",
      accent: "bg-amber-500",
      bgIcon: "bg-slate-50 text-amber-500 border-amber-500/20",
      progress: "bg-amber-500",
      icon: <AlertTriangle size={18} strokeWidth={2.2} />,
    },
    info: {
      border: "border-blue-700/30 shadow-blue-700/5",
      accent: "bg-blue-700",
      bgIcon: "bg-slate-50 text-blue-700 border-blue-700/20",
      progress: "bg-blue-700",
      icon: <Info size={18} strokeWidth={2.2} />,
    },
  };

  const currentStyle = styles[type] || styles.info;

  const containerClasses = isStandalone
    ? "fixed top-5 right-5 z-[999999] pointer-events-auto"
    : "relative pointer-events-auto";

  const isPaused = isHovered || isDragging;

  return (
    <div className={containerClasses}>
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          handleDragEnd();
        }}
        onMouseDown={(e) => handleDragStart(e.clientX)}
        onMouseMove={(e) => handleDragMove(e.clientX)}
        onMouseUp={handleDragEnd}
        onTouchStart={(e) => handleDragStart(e.touches[0].clientX)}
        onTouchMove={(e) => handleDragMove(e.touches[0].clientX)}
        onTouchEnd={handleDragEnd}
        style={{
          transform: dragOffsetX !== 0 ? `translateX(${dragOffsetX}px)` : undefined,
          opacity: dragOffsetX !== 0 ? Math.max(1 - Math.abs(dragOffsetX) / 250, 0) : undefined,
          cursor: isDragging ? "grabbing" : "grab",
        }}
        className={`group relative flex w-80 sm:w-96 select-text overflow-hidden rounded-lg border bg-white/95 backdrop-blur-md p-3.5 shadow-2xl transition-all duration-200 ease-out ${
          currentStyle.border
        } ${
          animate && dragOffsetX === 0
            ? "translate-x-0 opacity-100 scale-100"
            : !animate && dragOffsetX === 0
            ? "translate-x-12 opacity-0 scale-95"
            : ""
        }`}
      >
        <div className={`absolute left-0 top-0 bottom-0 w-1 ${currentStyle.accent}`} />

        <div className="flex w-full items-start gap-3 pl-1">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${currentStyle.bgIcon}`}>
            {currentStyle.icon}
          </div>

          <div className="flex-1 min-w-0 pt-0.5">
            <h4 className="text-xs sm:text-sm font-bold text-navy-internity leading-tight">
              {title}
            </h4>
            <p className="mt-0.5 text-xs text-slate-500 leading-normal wrap-break-words">
              {message}
            </p>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setAnimate(false);
              setTimeout(onClose, 200);
            }}
            className="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-500 transition-colors"
            title="Tutup"
          >
            <X size={14} />
          </button>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-50 overflow-hidden">
          <div
            className={`h-full ${currentStyle.progress}`}
            style={{
              animationName: "toast-progress",
              animationDuration: `${duration}ms`,
              animationTimingFunction: "linear",
              animationFillMode: "forwards",
              animationPlayState: isPaused ? "paused" : "running",
            }}
          />
        </div>

        <style jsx>{`
          @keyframes toast-progress {
            from {
              width: 100%;
            }
            to {
              width: 0%;
            }
          }
        `}</style>
      </div>
    </div>
  );
}

