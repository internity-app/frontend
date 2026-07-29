"use client";

import React, { useState, useEffect } from "react";
import Toast from "./Toast";
import { ToastItem, ToastType } from "@/lib/toast";

export default function GlobalToastManager() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handleApiToast = (event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent.detail) {
        const newToast: ToastItem = {
          id: customEvent.detail.id || Math.random().toString(),
          title: customEvent.detail.title || "Pemberitahuan",
          message: customEvent.detail.message || "",
          type: (customEvent.detail.type as ToastType) || "info",
          duration: customEvent.detail.duration || 3500,
        };

        // Limit stack to max 5 toasts simultaneously
        setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
      }
    };

    window.addEventListener("api-toast", handleApiToast);
    return () => window.removeEventListener("api-toast", handleApiToast);
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="fixed top-5 right-5 z-[999999] flex flex-col gap-2.5 items-end pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => (
        <Toast
          key={t.id}
          id={t.id}
          isOpen={true}
          title={t.title}
          message={t.message}
          type={t.type}
          duration={t.duration}
          isStandalone={false}
          onClose={() => removeToast(t.id)}
        />
      ))}
    </div>
  );
}
