export const toast = {
  success: (message: string, title: string = "Berhasil") => {
    window.dispatchEvent(new CustomEvent("api-toast", { detail: { title, message, type: "success" } }));
  },
  error: (message: string, title: string = "Error") => {
    window.dispatchEvent(new CustomEvent("api-toast", { detail: { title, message, type: "error" } }));
  },
  info: (message: string, title: string = "Info") => {
    window.dispatchEvent(new CustomEvent("api-toast", { detail: { title, message, type: "info" } }));
  }
};