import { i18n } from '@/lib/plugins/i18n'

export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastItem {
  id: string
  title: string
  message: string
  type: ToastType
  duration: number
}

export const toast = {
  success: (message: string, title = i18n.global.t('ui.toast.success'), duration = 3500) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'success', duration }
      })
    )
  },
  error: (message: string, title = i18n.global.t('ui.toast.error'), duration = 4000) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'error', duration }
      })
    )
  },
  info: (message: string, title = i18n.global.t('ui.toast.info'), duration = 3500) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'info', duration }
      })
    )
  },
  warning: (message: string, title = i18n.global.t('ui.toast.warning'), duration = 3500) => {
    window.dispatchEvent(
      new CustomEvent('api-toast', {
        detail: { title, message, type: 'warning', duration }
      })
    )
  }
}
