export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
}

export const toast = {
  success: (message: string, title: string = "Berhasil", duration: number = 3500) => {
    window.dispatchEvent(
      new CustomEvent("api-toast", {
        detail: { id: Math.random().toString(), title, message, type: "success", duration }
      })
    );
  },
  error: (message: string, title: string = "Gagal", duration: number = 4500) => {
    window.dispatchEvent(
      new CustomEvent("api-toast", {
        detail: { id: Math.random().toString(), title, message, type: "error", duration }
      })
    );
  },
  warning: (message: string, title: string = "Peringatan", duration: number = 4000) => {
    window.dispatchEvent(
      new CustomEvent("api-toast", {
        detail: { id: Math.random().toString(), title, message, type: "warning", duration }
      })
    );
  },
  info: (message: string, title: string = "Informasi", duration: number = 3500) => {
    window.dispatchEvent(
      new CustomEvent("api-toast", {
        detail: { id: Math.random().toString(), title, message, type: "info", duration }
      })
    );
  }
};