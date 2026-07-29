"use client";

import React, { useEffect, useState, useRef } from "react";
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

  // Timer & Remaining Time State
  const [remainingTime, setRemainingTime] = useState(duration);
  const startTimeRef = useRef<number | null>(null);

  // Drag / Swipe State
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const touchStartXRef = useRef<number>(0);

  // Initial Entrance Animation
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setAnimate(true), 20);
      return () => clearTimeout(timer);
    } else {
      setAnimate(false);
    }
  }, [isOpen]);

  // Precise Hover Pause & Resume Timer
  useEffect(() => {
    if (!isOpen || isHovered || isDragging) return;

    startTimeRef.current = Date.now();

    const closeTimer = setTimeout(() => {
      setAnimate(false);
      setTimeout(onClose, 300);
    }, remainingTime);

    return () => {
      if (startTimeRef.current !== null) {
        const elapsed = Date.now() - startTimeRef.current;
        setRemainingTime((prev) => Math.max(prev - elapsed, 0));
        startTimeRef.current = null;
      }
      clearTimeout(closeTimer);
    };
  }, [isOpen, isHovered, isDragging, remainingTime, onClose]);

  // Mouse Drag & Touch Swipe Event Handlers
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
      // Swiped far enough -> trigger dismiss animation
      setDragOffsetX(dragOffsetX > 0 ? 320 : -320);
      setAnimate(false);
      setTimeout(onClose, 200);
    } else {
      // Snap back smoothly
      setDragOffsetX(0);
    }
  };

  if (!isOpen) return null;

  const styles = {
    success: {
      border: "border-emerald-200/80 shadow-emerald-500/5",
      accent: "bg-emerald-500",
      bgIcon: "bg-emerald-50 text-emerald-600 border-emerald-100",
      progress: "bg-emerald-500",
      icon: <CheckCircle2 size={18} strokeWidth={2.2} />,
    },
    error: {
      border: "border-red-200/80 shadow-red-500/5",
      accent: "bg-red-500",
      bgIcon: "bg-red-50 text-red-600 border-red-100",
      progress: "bg-red-500",
      icon: <XCircle size={18} strokeWidth={2.2} />,
    },
    warning: {
      border: "border-amber-200/80 shadow-amber-500/5",
      accent: "bg-amber-500",
      bgIcon: "bg-amber-50 text-amber-600 border-amber-100",
      progress: "bg-amber-500",
      icon: <AlertTriangle size={18} strokeWidth={2.2} />,
    },
    info: {
      border: "border-sky-200/80 shadow-sky-500/5",
      accent: "bg-sky-500",
      bgIcon: "bg-sky-50 text-sky-600 border-sky-100",
      progress: "bg-sky-500",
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
        className={`group relative flex w-80 sm:w-96 select-none overflow-hidden rounded-xl border bg-white/95 backdrop-blur-md p-3.5 shadow-2xl transition-all duration-200 ease-out ${
          currentStyle.border
        } ${
          animate && dragOffsetX === 0
            ? "translate-x-0 opacity-100 scale-100"
            : !animate && dragOffsetX === 0
            ? "translate-x-12 opacity-0 scale-95"
            : ""
        }`}
      >
        {/* Left Vertical Accent Indicator */}
        <div className={`absolute left-0 top-0 bottom-0 w-1 ${currentStyle.accent}`} />

        {/* Main Content Flex */}
        <div className="flex w-full items-start gap-3 pl-1">
          {/* Status Icon Badge */}
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${currentStyle.bgIcon}`}>
            {currentStyle.icon}
          </div>

          {/* Text Content */}
          <div className="flex-1 min-w-0 pt-0.5">
            <h4 className="text-xs sm:text-sm font-bold text-zinc-900 leading-tight">
              {title}
            </h4>
            <p className="mt-0.5 text-xs text-zinc-600 leading-normal break-words">
              {message}
            </p>
          </div>

          {/* Close Action Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setAnimate(false);
              setTimeout(onClose, 200);
            }}
            className="shrink-0 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors"
            title="Tutup"
          >
            <X size={14} />
          </button>
        </div>

        {/* Progress Bar Indicator */}
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-zinc-100 overflow-hidden">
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
