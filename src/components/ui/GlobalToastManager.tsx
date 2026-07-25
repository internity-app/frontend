"use client";

import React, { useState, useEffect } from "react";
import Toast from "./Toast";

export default function GlobalToastManager() {
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" | "info" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "error"
  });

  useEffect(() => {
    const handleApiToast = (event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent.detail) {
        setToast({
          isOpen: true,
          title: customEvent.detail.title || "Pemberitahuan",
          message: customEvent.detail.message,
          type: customEvent.detail.type || "error"
        });
      }
    };

    window.addEventListener("api-toast", handleApiToast);
    return () => window.removeEventListener("api-toast", handleApiToast);
  }, []);

  return (
    <Toast
      isOpen={toast.isOpen}
      title={toast.title}
      message={toast.message}
      type={toast.type}
      onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
    />
  );
}
