import { useState, useCallback } from "react";

export interface AlertModalConfig {
  isOpen: boolean;
  title: string;
  message: string;
  variant?: "danger" | "warning" | "info" | "success";
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  showCancel?: boolean;
}

const initialConfig: AlertModalConfig = {
  isOpen: false,
  title: "",
  message: "",
  variant: "info",
  confirmText: "OK",
  cancelText: "Batal",
  showCancel: false,
};

export function useAlertModal() {
  const [alertConfig, setAlertConfig] = useState<AlertModalConfig>(initialConfig);

  const showAlert = useCallback((config: Omit<AlertModalConfig, "isOpen">) => {
    setAlertConfig({
      isOpen: true,
      variant: config.variant || "info",
      confirmText: config.confirmText || "OK",
      cancelText: config.cancelText || "Batal",
      showCancel: config.showCancel ?? false,
      ...config,
    });
  }, []);

  const closeAlert = useCallback(() => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  }, []);

  return {
    alertConfig,
    showAlert,
    closeAlert,
  };
}
