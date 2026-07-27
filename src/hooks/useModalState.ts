"use client";

import { useState, useCallback } from "react";

export type ModalMode = "create" | "edit" | "view";

export function useModalState<T = unknown>() {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<ModalMode>("create");
  const [selectedData, setSelectedData] = useState<T | null>(null);

  const openCreate = useCallback(() => {
    setMode("create");
    setSelectedData(null);
    setIsOpen(true);
  }, []);

  const openEdit = useCallback((data: T) => {
    setMode("edit");
    setSelectedData(data);
    setIsOpen(true);
  }, []);

  const openView = useCallback((data: T) => {
    setMode("view");
    setSelectedData(data);
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    setSelectedData(null);
  }, []);

  return {
    isOpen,
    mode,
    selectedData,
    openCreate,
    openEdit,
    openView,
    closeModal,
    setIsOpen,
    setSelectedData,
  };
}
