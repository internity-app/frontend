<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from 'vue-i18n'
import ToastItemComponent from './ToastItem.vue'
import type { ToastItem, ToastType } from '@/lib/toast'

const { t } = useI18n()
const toasts = ref<ToastItem[]>([])

const handleApiToast = (event: Event) => {
  const customEvent = event as CustomEvent
  if (customEvent.detail) {
    const newToast: ToastItem = {
      id: customEvent.detail.id || Math.random().toString(),
      title: customEvent.detail.title || t('ui.toast.default'),
      message: customEvent.detail.message || '',
      type: (customEvent.detail.type as ToastType) || 'info',
      duration: customEvent.detail.duration || 3500,
    }

    toasts.value = [newToast, ...toasts.value.slice(0, 4)]
  }
}

const removeToast = (id: string) => {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

onMounted(() => {
  window.addEventListener('api-toast', handleApiToast)
})

onBeforeUnmount(() => {
  window.removeEventListener('api-toast', handleApiToast)
})
</script>

<template>
  <Teleport to="body">
    <div class="fixed top-5 right-5 z-toast flex flex-col gap-2.5 items-end pointer-events-none px-4 sm:px-0">
      <ToastItemComponent
        v-for="t in toasts"
        :key="t.id"
        :id="t.id"
        :is-open="true"
        :title="t.title"
        :message="t.message"
        :type="t.type"
        :duration="t.duration"
        :is-standalone="false"
        @close="removeToast(t.id)"
      />
    </div>
  </Teleport>
</template>

