<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-vue-next'
import type { ToastType } from '@/lib/toast'

const props = withDefaults(defineProps<{
  id?: string
  isOpen: boolean
  title: string
  message: string
  type?: ToastType
  duration?: number
  isStandalone?: boolean
}>(), {
  type: 'success',
  duration: 3500,
  isStandalone: true
})

const emit = defineEmits(['close'])

const { t } = useI18n()
const animate = ref(false)
const isHovered = ref(false)
const isDragging = ref(false)
const dragOffsetX = ref(0)
const touchStartX = ref(0)
let timer: ReturnType<typeof setTimeout> | null = null
let autoCloseTimer: ReturnType<typeof setTimeout> | null = null

const startAutoCloseTimer = () => {
  if (autoCloseTimer) clearTimeout(autoCloseTimer)
  autoCloseTimer = setTimeout(() => {
    animate.value = false
    setTimeout(() => emit('close'), 300)
  }, props.duration)
}

const stopAutoCloseTimer = () => {
  if (autoCloseTimer) {
    clearTimeout(autoCloseTimer)
    autoCloseTimer = null
  }
}

onMounted(() => {
  if (props.isOpen) {
    timer = setTimeout(() => {
      animate.value = true
    }, 20)
    startAutoCloseTimer()
  }
})

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
  stopAutoCloseTimer()
})

const handleMouseEnter = () => {
  isHovered.value = true
  stopAutoCloseTimer()
}

const handleMouseLeave = () => {
  isHovered.value = false
  handleDragEnd()
  startAutoCloseTimer()
}

const handleDragStart = (clientX: number) => {
  isDragging.value = true
  touchStartX.value = clientX
  stopAutoCloseTimer()
}

const handleDragMove = (clientX: number) => {
  if (!isDragging.value) return
  dragOffsetX.value = clientX - touchStartX.value
}

const handleDragEnd = () => {
  if (!isDragging.value) return
  isDragging.value = false

  if (Math.abs(dragOffsetX.value) > 75) {
    dragOffsetX.value = dragOffsetX.value > 0 ? 320 : -320
    animate.value = false
    setTimeout(() => emit('close'), 200)
  } else {
    dragOffsetX.value = 0
    startAutoCloseTimer()
  }
}

const closeToast = () => {
  animate.value = false
  setTimeout(() => emit('close'), 200)
}

const styles = {
  success: {
    border: "border-teal-internity/30 shadow-teal-internity/5",
    accent: "bg-teal-internity",
    bgIcon: "bg-slate-50 text-teal-internity border-teal-internity/20",
    progress: "bg-teal-internity",
    icon: CheckCircle2,
  },
  error: {
    border: "border-red-600/30 shadow-red-600/5",
    accent: "bg-red-600",
    bgIcon: "bg-slate-50 text-red-600 border-red-600/20",
    progress: "bg-red-600",
    icon: XCircle,
  },
  warning: {
    border: "border-amber-500/30 shadow-amber-500/5",
    accent: "bg-amber-500",
    bgIcon: "bg-slate-50 text-amber-500 border-amber-500/20",
    progress: "bg-amber-500",
    icon: AlertTriangle,
  },
  info: {
    border: "border-blue-700/30 shadow-blue-700/5",
    accent: "bg-blue-700",
    bgIcon: "bg-slate-50 text-blue-700 border-blue-700/20",
    progress: "bg-blue-700",
    icon: Info,
  },
}

const currentStyle = computed(() => styles[props.type] || styles.info)
const isPaused = computed(() => isHovered.value || isDragging.value)
</script>

<template>
  <div v-if="isOpen" :class="isStandalone ? 'fixed top-5 right-5 z-50 pointer-events-auto' : 'relative pointer-events-auto'">
    <div
      @mouseenter="handleMouseEnter"
      @mouseleave="handleMouseLeave"
      @mousedown="handleDragStart($event.clientX)"
      @mousemove="handleDragMove($event.clientX)"
      @mouseup="handleDragEnd"
      @touchstart="handleDragStart($event.touches[0].clientX)"
      @touchmove="handleDragMove($event.touches[0].clientX)"
      @touchend="handleDragEnd"
      :style="{
        transform: dragOffsetX !== 0 ? `translateX(${dragOffsetX}px)` : undefined,
        opacity: dragOffsetX !== 0 ? Math.max(1 - Math.abs(dragOffsetX) / 250, 0) : undefined,
        cursor: isDragging ? 'grabbing' : 'grab',
      }"
      :class="[
        'group relative flex w-80 sm:w-96 select-text overflow-hidden rounded-lg border bg-white/95 backdrop-blur-md p-3.5 shadow-2xl transition-all duration-200 ease-out',
        currentStyle.border,
        animate && dragOffsetX === 0 ? 'translate-x-0 opacity-100 scale-100' : (!animate && dragOffsetX === 0 ? 'translate-x-12 opacity-0 scale-95' : '')
      ]"
    >
      <div :class="['absolute left-0 top-0 bottom-0 w-1', currentStyle.accent]"></div>

      <div class="flex w-full items-start gap-3 pl-1">
        <div :class="['flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', currentStyle.bgIcon]">
          <component :is="currentStyle.icon" :size="18" :stroke-width="2.2" />
        </div>

        <div class="flex-1 min-w-0 pt-0.5">
          <h4 class="text-xs sm:text-sm font-bold text-navy-internity leading-tight">
            {{ title }}
          </h4>
          <p class="mt-0.5 text-xs text-slate-500 leading-normal break-words">
            {{ message }}
          </p>
        </div>

        <button
          @click.stop="closeToast"
          class="shrink-0 rounded-md p-1 text-slate-500 hover:bg-slate-50 hover:text-slate-500 transition-colors"
          :title="t('ui.toast.close')"
        >
          <X :size="14" />
        </button>
      </div>

      <div class="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-50 overflow-hidden">
        <div
          :class="['h-full', currentStyle.progress]"
          :style="{
            animationName: 'toast-progress',
            animationDuration: `${duration}ms`,
            animationTimingFunction: 'linear',
            animationFillMode: 'forwards',
            animationPlayState: isPaused ? 'paused' : 'running',
          }"
        ></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes toast-progress {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}
</style>

