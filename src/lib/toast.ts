export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastItem {
  id: string
  title: string
  message: string
  type: ToastType
  duration: number
}

export const toast = {
  success: (message: string, title = 'Berhasil', duration = 3500) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'success', duration }
      })
    )
  },
  error: (message: string, title = 'Gagal', duration = 4000) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'error', duration }
      })
    )
  },
  info: (message: string, title = 'Informasi', duration = 3500) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'info', duration }
      })
    )
  },
  warning: (message: string, title = 'Peringatan', duration = 3500) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'warning', duration }
      })
    )
  }
}
