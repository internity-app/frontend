<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import jsQR from 'jsqr'
import { Loader2 } from '@lucide/vue'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const PAIRING_PATH = /\/pair\/([A-Za-z0-9_-]{1,64})\/?$/
const BARE_CODE = /^[A-Za-z0-9_-]{4,64}$/

const pairingCodeFromScan = (text: string): string | null => {
  const value = text.trim()
  try {
    const match = new URL(value).pathname.match(PAIRING_PATH)
    if (match) return match[1] ?? null
  } catch {
  }
  return BARE_CODE.test(value) ? value : null
}

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'scan', code: string): void
}>()

const { t } = useI18n()

type ScanStatus = 'starting' | 'scanning' | 'cameraDenied' | 'cameraUnavailable' | 'notPairingCode'

const video = ref<HTMLVideoElement | null>(null)
const status = ref<ScanStatus>('starting')
const canvas = document.createElement('canvas')
let stream: MediaStream | null = null
let frame = 0

const message = computed(() => (status.value === 'scanning' ? '' : t(`pairing.scan.${status.value}`)))
const isError = computed(() => status.value !== 'starting' && status.value !== 'scanning')

const stop = () => {
  cancelAnimationFrame(frame)
  stream?.getTracks().forEach((track) => track.stop())
  stream = null
}

const tick = () => {
  const el = video.value
  if (!el) return

  if (el.readyState >= el.HAVE_ENOUGH_DATA && el.videoWidth > 0) {
    const scale = Math.min(1, 480 / el.videoWidth)
    canvas.width = Math.round(el.videoWidth * scale)
    canvas.height = Math.round(el.videoHeight * scale)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (ctx) {
      ctx.drawImage(el, 0, 0, canvas.width, canvas.height)
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'dontInvert' })
      if (result?.data) {
        const code = pairingCodeFromScan(result.data)
        if (code) {
          emit('scan', code)
          return
        }
        status.value = 'notPairingCode'
      }
    }
  }
  frame = requestAnimationFrame(tick)
}

const start = async (el: HTMLVideoElement) => {
  status.value = 'starting'
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
  } catch (error) {
    status.value = error instanceof DOMException && error.name === 'NotAllowedError' ? 'cameraDenied' : 'cameraUnavailable'
    return
  }
  if (!video.value) {
    stop()
    return
  }
  el.srcObject = stream
  try {
    await el.play()
  } catch {
    status.value = 'cameraUnavailable'
    stop()
    return
  }
  status.value = 'scanning'
  tick()
}

watch(video, (el) => {
  if (el) void start(el)
  else stop()
})

onBeforeUnmount(stop)
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('pairing.scan.title') }}</DialogTitle>
        <DialogDescription>{{ t('pairing.scan.description') }}</DialogDescription>
      </DialogHeader>

      <div class="relative aspect-square w-full overflow-hidden rounded-xl bg-black">
        <video ref="video" class="h-full w-full object-cover" playsinline muted />
        <div v-if="status === 'starting'" class="absolute inset-0 flex items-center justify-center">
          <Loader2 class="size-8 animate-spin text-white" />
        </div>
      </div>

      <p v-if="message" role="status" :class="['text-sm', isError ? 'text-destructive' : 'text-slate-500']">{{ message }}</p>

      <RouterLink :to="{ name: 'pairing.claim' }" class="text-sm font-semibold text-navy-internity underline underline-offset-4" @click="emit('update:open', false)">
        {{ t('pairing.scan.manual') }}
      </RouterLink>
    </DialogContent>
  </Dialog>
</template>
